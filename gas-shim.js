/* Voteku: penghubung tampilan statis (GitHub Pages) ke backend Google Apps Script.
   Meniru google.script.run agar kode halaman tidak perlu berubah.
   Permintaan: POST text/plain (tanpa preflight CORS) berisi {"fn":"nama","args":[...]}. */
(function () {
  var API = String(window.VOTEKU_API || "").trim();
  var sah = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(API);
  if (!sah) {
    document.addEventListener("DOMContentLoaded", function () {
      var b = document.createElement("div"); b.setAttribute("role", "alert");
      b.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:100000;background:#fff4f2;color:#7a1410;border-bottom:3px solid #b3261e;padding:10px 14px;font:14px/1.4 sans-serif";
      b.textContent = "Alamat backend belum diisi. Buka berkas config.js lalu isi VOTEKU_API dengan alamat /exec dari Apps Script. Halaman ini berjalan sebagai tampilan contoh.";
      document.body.appendChild(b);
    });
    return;
  }
  var BATAS_MS = 45000;
  function bungkus(ok, gagal) {
    return new Proxy({}, { get: function (_, nama) {
      if (nama === "withSuccessHandler") return function (f) { return bungkus(f, gagal); };
      if (nama === "withFailureHandler") return function (f) { return bungkus(ok, f); };
      if (typeof nama !== "string") return undefined;
      return function () {
        var args = Array.prototype.slice.call(arguments);
        var ctl = (typeof AbortController === "function") ? new AbortController() : null;
        var timer = ctl ? setTimeout(function () { ctl.abort(); }, BATAS_MS) : null;
        fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ fn: nama, args: args }), signal: ctl ? ctl.signal : undefined })
          .then(function (r) { return r.text(); })
          .then(function (t) {
            if (timer) clearTimeout(timer);
            var h; try { h = JSON.parse(t); } catch (e) { if (gagal) gagal(new Error("Respons server tidak terbaca. Periksa alamat backend dan versi penerapan.")); return; }
            if (ok) ok(h);
          }, function (e) {
            if (timer) clearTimeout(timer);
            if (gagal) gagal(e && e.name === "AbortError" ? new Error("Server terlalu lama menjawab.") : (e || new Error("Koneksi gagal.")));
          });
      };
    } });
  }
  window.google = window.google || {}; window.google.script = { run: bungkus(null, null) };
})();
