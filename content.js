(() => {
    let isEnabled = true;
    let wasMutedBeforeAd = null;
    let wasRateBeforeAd = null;
    let adActive = false;
    let lastCountTime = 0;
    let rafScheduled = false;
    let adPollTimer = null;

    const SKIP_SELECTORS = [
        "button.ytp-skip-ad-button",
        "button.ytp-ad-skip-button-modern",
        ".ytp-skip-ad-button",
        ".ytp-ad-skip-button",
        ".ytp-ad-skip-button-container button",
        "[id^='skip-button'] button",
        ".ytp-ad-overlay-close-button"
    ].join(", ");

    function findVisibleSkipButton() {
        const directMatches = document.querySelectorAll(SKIP_SELECTORS);
        for (const btn of directMatches) {
            if (btn.offsetParent !== null) return btn;
        }

        // Fallback if YouTube randomizes skip button class names
        const player = document.querySelector("#movie_player");
        if (!player) return null;
        const buttons = player.querySelectorAll("button");
        for (const btn of buttons) {
            if (btn.offsetParent === null) continue;
            const text = (btn.textContent || "").trim().toLowerCase();
            if (text === "skip" || text === "skip ad" || text === "skip ads") {
                return btn;
            }
        }
        return null;
    }

    function simulateClick(el) {
        if (!el) return;
        for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
            el.dispatchEvent(
                new MouseEvent(type, {
                    view: window,
                    bubbles: true,
                    cancelable: true,
                    composed: true
                })
            );
        }
    }

    function stopAdPolling() {
        if (adPollTimer !== null) {
            clearInterval(adPollTimer);
            adPollTimer = null;
        }
    }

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
        if (!isEnabled) {
            stopAdPolling();
            return;
        }

        const player = document.querySelector("#movie_player, .html5-video-player");
        const video = document.querySelector("video.html5-main-video");
        const skipBtn = findVisibleSkipButton();

        if (skipBtn) {
            simulateClick(skipBtn);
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
            if (adPollTimer === null) {
                adPollTimer = setInterval(handleAds, 100);
            }
            video.muted = true;
            video.playbackRate = 16;
            if (Number.isFinite(video.duration) && video.duration > 0.2) {
                const targetTime = video.duration - 0.1;
                if (video.currentTime < targetTime) {
                    video.currentTime = targetTime;
                }
            }
            incrementBlockedCount();
        } else if (adActive) {
            adActive = false;
            stopAdPolling();
            if (video) {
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
            attributeFilter: ["class", "style", "hidden"]
        });
    }

    if (document.body) {
        startObserver();
    } else {
        document.addEventListener("DOMContentLoaded", startObserver, { once: true });
    }


    window.addEventListener("yt-navigate-finish", scheduleHandleAds);
})();
