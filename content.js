(() => {
    let isEnabled = true;
    let wasMutedBeforeAd = null;
    let wasRateBeforeAd = null;
    let adActive = false;
    let lastCountTime = 0;
    let rafScheduled = false;

    const SKIP_SELECTORS = [
        "button.ytp-ad-skip-button-modern",
        ".ytp-skip-ad-button",
        ".ytp-ad-skip-button",
        ".ytp-ad-overlay-close-button"
    ].join(", ");

    function syncState(enabled) {
        isEnabled = enabled;
        document.documentElement.classList.toggle("yt-adblock-enabled", isEnabled);
        window.postMessage({ type: "YT_ADBLOCK_STATE", enabled: isEnabled }, "*");
    }

    function incrementBlockedCount() {
        if (!chrome.runtime?.id) return;
        const now = Date.now();

        if (now - lastCountTime < 1500) return;
        lastCountTime = now;

        chrome.storage.local.get({ blockedCount: 0 }, (res) => {
            if (chrome.runtime.lastError || !chrome.runtime?.id) return;
            chrome.storage.local.set({ blockedCount: res.blockedCount + 1 });
        });
    }


    window.addEventListener("message", (event) => {
        if (event.source !== window) return;
        if (event.data && event.data.type === "YT_ADBLOCK_STRIPPED") {
            incrementBlockedCount();
        }
    });

    function handleAds() {
        rafScheduled = false;
        if (!isEnabled) return;

        const player = document.querySelector("#movie_player, .html5-video-player");
        const video = document.querySelector("video.html5-main-video");
        const skipBtn = document.querySelector(SKIP_SELECTORS);

        if (skipBtn) {
            skipBtn.click();
            incrementBlockedCount();
        }

        const isAdShowing =
            player &&
            (player.classList.contains("ad-showing") ||
                player.classList.contains("ad-interrupting"));

        if (isAdShowing && video) {
            if (!adActive) {
                adActive = true;
                wasMutedBeforeAd = video.muted;
                wasRateBeforeAd = video.playbackRate;
            }
            video.muted = true;
            video.playbackRate = 16;
            if (Number.isFinite(video.duration) && video.duration > 0) {
                video.currentTime = video.duration;
            }
            incrementBlockedCount();
        } else if (adActive && video) {
            adActive = false;
            if (wasMutedBeforeAd !== null) {
                video.muted = wasMutedBeforeAd;
                wasMutedBeforeAd = null;
            }
            if (wasRateBeforeAd !== null) {
                video.playbackRate = wasRateBeforeAd;
                wasRateBeforeAd = null;
            }
        }
    }

    function scheduleHandleAds() {
        if (rafScheduled || !isEnabled) return;
        rafScheduled = true;
        requestAnimationFrame(handleAds);
    }


    if (chrome.runtime?.id) {
        chrome.storage.local.get({ enabled: true }, (res) => {
            if (chrome.runtime.lastError) return;
            syncState(res.enabled);
            handleAds();
        });

        chrome.storage.onChanged.addListener((changes, area) => {
            if (area === "local" && changes.enabled) {
                syncState(changes.enabled.newValue);
                if (changes.enabled.newValue) {
                    scheduleHandleAds();
                }
            }
        });
    }


    function startObserver() {
        const target = document.body || document.documentElement;
        const observer = new MutationObserver(scheduleHandleAds);
        observer.observe(target, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class"]
        });
    }

    if (document.body) {
        startObserver();
    } else {
        document.addEventListener("DOMContentLoaded", startObserver, { once: true });
    }


    window.addEventListener("yt-navigate-finish", scheduleHandleAds);
})();
