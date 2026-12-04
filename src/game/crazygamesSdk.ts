/**
 * Isolated CrazyGames SDK Adapter for Deep Haul
 *
 * PRE-APPROVAL POLICY:
 * - ADS_ENABLED MUST remain `false` at startup and during pre-approval builds.
 * - Zero pre-roll ads, zero startup interruptions, zero active ad calls until
 *   CrazyGames approval and official SDK script injection in index.html:
 *   <script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>
 */

export interface RewardedAdResult {
  granted: boolean;
  reason: 'PRE_APPROVAL_DISABLED' | 'SESSION_LIMIT_REACHED' | 'SDK_UNAVAILABLE' | 'AD_FINISHED' | 'AD_ERROR';
}

interface CrazyGamesV3Window extends Window {
  CrazyGames?: {
    SDK?: {
      game?: {
        gameplayStart?: () => void;
        gameplayStop?: () => void;
        happytime?: () => void;
      };
      ad?: {
        requestAd?: (
          type: 'midgame' | 'rewarded',
          callbacks: {
            adStarted?: () => void;
            adFinished?: () => void;
            adError?: (error: unknown) => void;
          }
        ) => void;
      };
    };
  };
}

class CrazyGamesAdapter {
  /**
   * Flip to `true` ONLY after CrazyGames approval and official SDK script tag setup.
   */
  public readonly ADS_ENABLED = false;

  private readonly MIDGAME_COOLDOWN_MS = 4 * 60 * 1000; // 4 minutes minimum between midgame ads
  private readonly EARLY_PLAY_GUARD_MS = 4 * 60 * 1000; // Never trigger midgame ads in first 4 minutes

  private sessionStartMs = Date.now();
  private lastMidgameAdMs = 0;
  private isGameplayActive = false;
  private rescuedUsedThisSession = false;

  private get sdk() {
    if (typeof window === 'undefined') return undefined;
    return (window as CrazyGamesV3Window).CrazyGames?.SDK;
  }

  /**
   * Call only once the player actually has real control and begins diving/interacting.
   */
  public onGameplayStart(): void {
    if (this.isGameplayActive) return;
    this.isGameplayActive = true;
    try {
      this.sdk?.game?.gameplayStart?.();
    } catch {
      // Safe no-op when SDK is not loaded
    }
  }

  /**
   * Call when the run ends, enters collapse decision, or opens blocking modal overlays.
   */
  public onGameplayStop(): void {
    if (!this.isGameplayActive) return;
    this.isGameplayActive = false;
    try {
      this.sdk?.game?.gameplayStop?.();
    } catch {
      // Safe no-op when SDK is not loaded
    }
  }

  /**
   * Call on major milestones (new biome unlock, mythic relic merge, large extraction haul).
   */
  public onHappyMoment(): void {
    try {
      this.sdk?.game?.happytime?.();
    } catch {
      // Safe no-op when SDK is not loaded
    }
  }

  /**
   * Enforces CrazyGames midgame ad safety rules:
   * - Disabled pre-approval
   * - Never during the first 3 minutes of session or early runs
   * - At most once every 3 minutes
   */
  public canTriggerMidgameAd(runsCompleted: number): boolean {
    if (!this.ADS_ENABLED) return false;
    if (runsCompleted < 3) return false;
    const now = Date.now();
    if (now - this.sessionStartMs < this.EARLY_PLAY_GUARD_MS) return false;
    if (this.lastMidgameAdMs > 0 && now - this.lastMidgameAdMs < this.MIDGAME_COOLDOWN_MS) return false;
    return true;
  }

  /**
   * Pre-wired Midgame Ad hook (safe no-op while ADS_ENABLED is false).
   */
  public async requestMidgameAd(runsCompleted: number): Promise<boolean> {
    if (!this.canTriggerMidgameAd(runsCompleted)) return false;
    const adApi = this.sdk?.ad;
    if (!adApi?.requestAd) return false;

    this.lastMidgameAdMs = Date.now();
    return new Promise((resolve) => {
      try {
        adApi.requestAd?.('midgame', {
          adFinished: () => resolve(true),
          adError: () => resolve(false),
        });
      } catch {
        resolve(false);
      }
    });
  }

  public canUseRescueHook(): boolean {
    return !this.rescuedUsedThisSession;
  }

  /**
   * Pre-wired Rewarded Ad hook for Emergency Rescue during Shaft Collapse (max 1 per session).
   * Post-approval: wire `this.sdk?.ad?.requestAd('rewarded', ...)` when ADS_ENABLED is true.
   */
  public async triggerRewardedSaveMock(): Promise<RewardedAdResult> {
    if (!this.ADS_ENABLED) {
      return { granted: false, reason: 'PRE_APPROVAL_DISABLED' };
    }
    if (this.rescuedUsedThisSession) {
      return { granted: false, reason: 'SESSION_LIMIT_REACHED' };
    }
    const adApi = this.sdk?.ad;
    if (!adApi?.requestAd) {
      return { granted: false, reason: 'SDK_UNAVAILABLE' };
    }

    return new Promise((resolve) => {
      try {
        adApi.requestAd?.('rewarded', {
          adFinished: () => {
            this.rescuedUsedThisSession = true;
            resolve({ granted: true, reason: 'AD_FINISHED' });
          },
          adError: () => resolve({ granted: false, reason: 'AD_ERROR' }),
        });
      } catch {
        resolve({ granted: false, reason: 'AD_ERROR' });
      }
    });
  }

  /**
   * Pre-wired Rewarded Ad hook for 2x Extraction Haul bonus.
   * Post-approval: wire `this.sdk?.ad?.requestAd('rewarded', ...)` when ADS_ENABLED is true.
   */
  public async triggerRewardedDoubleMock(): Promise<RewardedAdResult> {
    if (!this.ADS_ENABLED) {
      return { granted: false, reason: 'PRE_APPROVAL_DISABLED' };
    }
    const adApi = this.sdk?.ad;
    if (!adApi?.requestAd) {
      return { granted: false, reason: 'SDK_UNAVAILABLE' };
    }

    return new Promise((resolve) => {
      try {
        adApi.requestAd?.('rewarded', {
          adFinished: () => resolve({ granted: true, reason: 'AD_FINISHED' }),
          adError: () => resolve({ granted: false, reason: 'AD_ERROR' }),
        });
      } catch {
        resolve({ granted: false, reason: 'AD_ERROR' });
      }
    });
  }
}

export const crazyGamesSdk = new CrazyGamesAdapter();
