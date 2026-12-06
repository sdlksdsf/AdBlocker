// Runs in MAIN world only while the user has enabled Privacy Guard. The website
// can tamper with these hooks/signals; browser contentSettings remains authoritative.
(() => {
  if (window.__hushGuardInstalled) return;
  const EVENT = "hush:permission-attempt";
  const STATE = "hush:privacy-state";
  let enabled = true;
  const last = new Map();
  const announce = (kind) => {
    const now = Date.now();
    if (now - (last.get(kind) || 0) < 5000) return;
    last.set(kind, now);
    document.dispatchEvent(new CustomEvent(EVENT, { detail: kind }));
  };
  function wrap(object, key, replacement) {
    if (!object || typeof object[key] !== "function") return;
    const original = object[key];
    try {
      object[key] = replacement(original);
    } catch {}
  }
  const denied = () =>
    new DOMException("Denied by Hush Privacy Guard.", "NotAllowedError");
  const denyLocation = (error) => {
    queueMicrotask(() => {
      if (typeof error === "function")
        error({
          code: 1,
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
          message: "Location blocked by Hush Privacy Guard.",
        });
    });
  };
  wrap(
    navigator.geolocation,
    "getCurrentPosition",
    (original) =>
      function (success, error, options) {
        if (!enabled) return original.call(this, success, error, options);
        announce("geolocation");
        denyLocation(error);
      },
  );
  wrap(
    navigator.geolocation,
    "watchPosition",
    (original) =>
      function (success, error, options) {
        if (!enabled) return original.call(this, success, error, options);
        announce("geolocation");
        denyLocation(error);
        return 0;
      },
  );
  wrap(
    navigator.mediaDevices,
    "getUserMedia",
    (original) =>
      function (constraints) {
        if (!enabled) return original.call(this, constraints);
        if (constraints?.video) announce("camera");
        if (constraints?.audio) announce("microphone");
        return Promise.reject(denied());
      },
  );
  wrap(
    window.Notification,
    "requestPermission",
    (original) =>
      function (callback) {
        if (!enabled) return original.call(this, callback);
        announce("notifications");
        if (typeof callback === "function")
          queueMicrotask(() => callback("denied"));
        return Promise.resolve("denied");
      },
  );
  // Isolated-world content script bridges settings changes into this realm.
  document.addEventListener(STATE, (event) => {
    if (event.detail === "off") enabled = false;
    else if (event.detail === "on") enabled = true;
  });
  Object.defineProperty(window, "__hushGuardInstalled", {
    value: true,
    configurable: true,
  });
})();
