const RULESET_ID = "yt_ad_rules";

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get({ enabled: true, blockedCount: 0 }, (res) => {
    chrome.storage.local.set({
      enabled: res.enabled,
      blockedCount: res.blockedCount
    });
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.enabled) {
    const enabled = changes.enabled.newValue;
    chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: enabled ? [RULESET_ID] : [],
      disableRulesetIds: enabled ? [] : [RULESET_ID]
    });
  }
});
