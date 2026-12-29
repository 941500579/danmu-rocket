// Shadowrocket JS has no URL global; minimal polyfill for bilibiliEx scripts.
if (typeof URL === "undefined") {
  var URL = function (input) {
    var m = String(input).match(/^([a-zA-Z][a-zA-Z0-9+.-]*:)?\/\/([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/);
    if (!m) throw new TypeError("Invalid URL: " + input);
    this.protocol = m[1] || "https:";
    var authority = m[2] || "";
    var at = authority.lastIndexOf("@");
    if (at >= 0) authority = authority.slice(at + 1);
    var colon = authority.lastIndexOf(":");
    if (colon >= 0 && /^\d*$/.test(authority.slice(colon + 1))) {
      this.hostname = authority.slice(0, colon);
      this.port = authority.slice(colon + 1);
    } else { this.hostname = authority; this.port = ""; }
    this.pathname = m[3] || "/";
    this.hash = m[5] || "";
    var params = [];
    var query = (m[4] || "").replace(/^\?/, "");
    if (query) query.split("&").forEach(function (pair) {
      if (!pair) return;
      var i = pair.indexOf("=");
      var k = i >= 0 ? pair.slice(0, i) : pair;
      var v = i >= 0 ? pair.slice(i + 1) : "";
      try { k = decodeURIComponent(k.replace(/\+/g, " ")); } catch (e) {}
      try { v = decodeURIComponent(v.replace(/\+/g, " ")); } catch (e) {}
      params.push([k, v]);
    });
    this._params = params;
    var self = this;
    this.searchParams = {
      get: function (k) { for (var i = 0; i < params.length; i++) if (params[i][0] === k) return params[i][1]; return null; },
      set: function (k, v) { var found = false; for (var i = 0; i < params.length; i++) { if (params[i][0] === k) { if (!found) { params[i][1] = String(v); found = true; } else { params.splice(i, 1); i--; } } } if (!found) params.push([k, String(v)]); },
      has: function (k) { return this.get(k) !== null; },
      delete: function (k) { for (var i = params.length - 1; i >= 0; i--) if (params[i][0] === k) params.splice(i, 1); },
      toString: function () { return params.map(function (p) { return encodeURIComponent(p[0]) + "=" + encodeURIComponent(p[1]); }).join("&"); }
    };
    if (typeof Symbol !== "undefined" && Symbol.iterator) {
      this.searchParams[Symbol.iterator] = function () {
        var i = 0;
        return { next: function () { return i < params.length ? { value: params[i++], done: false } : { done: true }; } };
      };
    }
    Object.defineProperty(this, "search", { get: function () { var s = self.searchParams.toString(); return s ? "?" + s : ""; } });
    Object.defineProperty(this, "host", { get: function () { return self.port ? self.hostname + ":" + self.port : self.hostname; } });
    Object.defineProperty(this, "href", { get: function () { return self.protocol + "//" + self.host + self.pathname + self.search + self.hash; } });
    Object.defineProperty(this, "origin", { get: function () { return self.protocol + "//" + self.host; } });
  };
  URL.prototype.toString = function () { return this.href; };
}
// bilibiliEx Shadowrocket (小火箭) port
// Upstream: https://github.com/nekosayax/bilibiliEx by nekosayax, AGPL-3.0.
// This file is a copy of the upstream Surge script with small Shadowrocket
// compatibility guards only: $argument accepts k=v;k=v as well as JSON,
// $utils.ungzip is optional (compressed gRPC frames pass through untouched
// when unavailable), TextEncoder/TextDecoder fallbacks, and clearing
// $persistentStore writes an empty string instead of null.
function __rocketParseArgument(s){try{return JSON.parse(s)}catch(e){}const o={};String(s).split(/[;&]/).forEach(function(p){const i=p.indexOf("=");if(i>0){const v=p.slice(i+1);o[p.slice(0,i)]=/^-?\d+$/.test(v)?Number(v):v;}});return o;}
const SETTINGS_STORAGE_KEY = "BiliBiliEx.Settings";
function loadSettings() {
	const settings = {};
	if (typeof $argument === "string" && $argument) Object.assign(settings, __rocketParseArgument($argument));
	const stored = $persistentStore.read(SETTINGS_STORAGE_KEY);
	if (stored) Object.assign(settings, JSON.parse(stored));
	return settings;
}

function enabled(settings, key) {
	return !(key in settings) || settings[key] === true || settings[key] === 1;
}

function emptyGrpc() {
	$done({
		response: {
			status: 200,
			headers: { "Content-Type": "application/grpc", "Content-Length": "5", "grpc-status": "0" },
			body: new Uint8Array(5),
		},
	});
}

function runViewEndRequest(settings) {
	if (!enabled(settings, "hideViewEndPage")) {
		$done({});
		return;
	}
	emptyGrpc();
}

function runLiveQualityRequest(settings) {
	if (!enabled(settings, "liveHighestQuality")) {
		$done({});
		return;
	}
	const raw = $request.url;
	const hashIndex = raw.indexOf("#");
	const head = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
	const tail = hashIndex >= 0 ? raw.slice(hashIndex) : "";
	const queryIndex = head.indexOf("?");
	if (queryIndex < 0) {
		$done({});
		return;
	}
	let changed = false;
	const params = head.slice(queryIndex + 1).split("&").map(param => {
		const eq = param.indexOf("=");
		const key = eq >= 0 ? param.slice(0, eq) : param;
		if (key !== "qn") return param;
		if (eq >= 0 && param.slice(eq + 1) === "30000") return param;
		changed = true;
		return "qn=30000";
	});
	if (!changed) {
		$done({});
		return;
	}
	$done({ url: head.slice(0, queryIndex + 1) + params.join("&") + tail });
}

function runSearchWordsRequest(settings, pathname) {
	if (!enabled(settings, "hideSearchDefaultWords")) {
		$done({});
		return;
	}
	if (pathname === "/bilibili.app.interface.v1.Search/DefaultWords") {
		emptyGrpc();
	} else {
		$done({
			response: {
				status: 200,
				headers: { "Content-Type": "application/json" },
				body: "{}",
			},
		});
	}
}

(function () {
	const pathname = new URL($request.url).pathname;
	const settings = loadSettings();
	if (pathname === "/bilibili.app.viewunite.v1.View/ViewEndPage") {
		runViewEndRequest(settings);
	} else if (pathname === "/bilibili.app.interface.v1.Search/DefaultWords" || /^\/search_svr\/v\d+\/Search\/recommend_words$/.test(pathname)) {
		runSearchWordsRequest(settings, pathname);
	} else if (pathname === "/xlive/app-room/v2/index/getRoomPlayInfo") {
		runLiveQualityRequest(settings);
	} else {
		$done({});
	}
})();
