chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message && message.type === "page_identity") {
    sendResponse({ host: window.location.hostname, title: document.title });
    return false;
  }
  return false;
});

setInterval(() => {
  chrome.runtime.sendMessage({ type: "page_heartbeat" }).catch(() => {});
}, 5000);
