(() => {
    let isEnabled = true;

   
    window.addEventListener("message", (event) => {
        if (event.source !== window) return;
        if (event.data && event.data.type === "YT_ADBLOCK_STATE") {
            isEnabled = Boolean(event.data.enabled);
        }
    });

    function stripAds(data) {
        if (!isEnabled || !data || typeof data !== "object") return data;

        let stripped = false;
        if (Array.isArray(data.adPlacements) && data.adPlacements.length > 0) {
            delete data.adPlacements;
            stripped = true;
        }
        if (Array.isArray(data.playerAds) && data.playerAds.length > 0) {
            delete data.playerAds;
            stripped = true;
        }
        if (Array.isArray(data.adSlots) && data.adSlots.length > 0) {
            delete data.adSlots;
            stripped = true;
        }

        if (stripped) {
            window.postMessage({ type: "YT_ADBLOCK_STRIPPED" }, "*");
        }
        return data;
    }

    
    let initialResponse = window.ytInitialPlayerResponse;
    if (initialResponse) {
        stripAds(initialResponse);
    }
    try {
        Object.defineProperty(window, "ytInitialPlayerResponse", {
            configurable: true,
            get() {
                return initialResponse;
            },
            set(val) {
                initialResponse = stripAds(val);
            }
        });
    } catch (_) {
       
    }

  
    const originalFetch = window.fetch;
    window.fetch = async function (...args) {
        const response = await originalFetch.apply(this, args);
        if (!isEnabled) return response;

        const url = typeof args[0] === "string" ? args[0] : args[0]?.url || "";
        if (!url.includes("/youtubei/v1/player")) {
            return response;
        }

        try {
            const cloned = response.clone();
            const json = await cloned.json();
            stripAds(json);

            return new Response(JSON.stringify(json), {
                status: response.status,
                statusText: response.statusText,
                headers: response.headers
            });
        } catch (_) {
            return response;
        }
    };
})();
