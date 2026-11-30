/* 日记页的交互。没有脚本时，正反两面上下排，文字全部可读。
   掀角翻页（可拖）、悬停时纸张随手微倾、读到时墨迹洇定、
   第三人称时整页退后一步、书签跟着读到的月份走、“何止”可以一直添笔。 */
(function () {
  var d = document, root = d.documentElement;
  root.classList.add("js");
  var KEY = "cc-diary-person";
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- 正反叶 ---------- */
  function setFace(leaf, toBack) {
    var front = leaf.querySelector(".front"), back = leaf.querySelector(".back");
    if (!front || !back) return;
    leaf.classList.toggle("is-back", toBack);
    front.setAttribute("aria-hidden", toBack ? "true" : "false");
    back.setAttribute("aria-hidden", toBack ? "false" : "true");
    front.inert = toBack;
    back.inert = !toBack;
  }
  function turn(leaf, toBack, focus) {
    if (leaf.classList.contains("is-back") === toBack) return;
    setFace(leaf, toBack);
    leaf.classList.remove("peek", "turning"); void leaf.offsetWidth; leaf.classList.add("turning");
    if (focus) {
      var next = leaf.querySelector(toBack ? ".back .corner" : ".front .corner");
      if (next) next.focus({ preventScroll: true });
    }
  }

  var leaves = d.querySelectorAll(".leaf");
  leaves.forEach(function (leaf) {
    setFace(leaf, false);
    leaf.addEventListener("animationend", function (e) { if (e.animationName === "lift") leaf.classList.remove("turning"); });
  });

  d.querySelectorAll(".corner").forEach(function (btn) {
    btn.hidden = false;
    var leaf = btn.closest(".leaf"), inner = leaf.querySelector(".leaf-inner");
    var drag = null;

    btn.addEventListener("click", function (e) {           // 键盘（Enter / 空格）走这里
      if (e.detail !== 0) return;
      turn(leaf, !leaf.classList.contains("is-back"), true);
    });
    btn.addEventListener("pointerenter", function () { if (!drag) leaf.classList.add("peek"); });
    btn.addEventListener("pointerleave", function () { if (!drag) leaf.classList.remove("peek"); });

    btn.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, w: leaf.getBoundingClientRect().width, back: leaf.classList.contains("is-back"), p: 0, moved: false };
      leaf.classList.add("dragging"); leaf.classList.remove("peek");
      inner.style.transition = "none";
    });
    btn.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (Math.abs(dx) > 4) drag.moved = true;
      var p = Math.max(0, Math.min(1, (drag.back ? dx : -dx) / (drag.w * 0.75)));
      drag.p = p;
      var a = drag.back ? -180 + 180 * p : -180 * p;
      inner.style.transform = "rotateY(" + a + "deg)";
    });
    function end() {
      if (!drag) return;
      var g = drag; drag = null;
      leaf.classList.remove("dragging");
      inner.style.transition = ""; inner.style.transform = "";
      if (!g.moved || g.p > 0.35) turn(leaf, !g.back, false);   // 轻点，或拖过三分之一 = 翻
    }
    btn.addEventListener("pointerup", end);
    btn.addEventListener("pointercancel", end);
  });

  /* 纸张随手微倾，光从指尖那边过来 */
  if (finePointer && !still) {
    leaves.forEach(function (leaf) {
      var raf = 0;
      leaf.addEventListener("pointermove", function (e) {
        if (leaf.classList.contains("dragging")) return;
        var r = leaf.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          leaf.style.setProperty("--ry", ((x - 0.5) * 4).toFixed(2) + "deg");
          leaf.style.setProperty("--rx", ((0.5 - y) * 3).toFixed(2) + "deg");
          leaf.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
          leaf.style.setProperty("--my", (y * 100).toFixed(1) + "%");
          leaf.classList.add("lit");
        });
      });
      leaf.addEventListener("pointerleave", function () {
        cancelAnimationFrame(raf);
        leaf.style.setProperty("--rx", "0deg"); leaf.style.setProperty("--ry", "0deg");
        leaf.classList.remove("lit");
      });
    });
  }

  var bar = d.querySelector(".toolbar");
  if (bar) bar.hidden = false;

  var all = d.querySelector("[data-flip-all]");
  if (all) all.addEventListener("click", function () {
    var toBack = all.getAttribute("aria-pressed") !== "true";
    all.setAttribute("aria-pressed", toBack ? "true" : "false");
    all.textContent = toBack ? "把每一页都放回去" : "把每一页都翻过来";
    var i = 0;
    leaves.forEach(function (leaf) {
      var r = leaf.getBoundingClientRect(), visible = r.bottom > 0 && r.top < innerHeight;
      if (visible && !still) { setTimeout(function () { turn(leaf, toBack); }, 90 * i++); }
      else setFace(leaf, toBack);
    });
  });

  /* ---------- 人称：第三人称时退后一步 ---------- */
  var pr = d.querySelectorAll(".pr"), seg = d.querySelectorAll("[data-person]");
  function setPerson(p, animate) {
    root.classList.toggle("afar", p === "3");
    seg.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.person === p ? "true" : "false"); });
    pr.forEach(function (s) {
      var t = p === "3" ? s.dataset.t : s.dataset.s;
      if (s.textContent === t) return;
      if (!animate || still) { s.textContent = t; return; }
      s.classList.add("swap");
      setTimeout(function () { s.textContent = t; s.classList.remove("swap"); }, 280);
    });
    try { localStorage.setItem(KEY, p); } catch (e) {}
  }
  seg.forEach(function (b) { b.addEventListener("click", function () { setPerson(b.dataset.person, true); }); });
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved === "3") setPerson("3", false);

  /* ---------- 书签：跟着读到的那一部分走 ---------- */
  var mark = d.querySelector(".bookmark"), here = mark && mark.querySelector("[data-here]");
  if (mark && "IntersectionObserver" in window) {
    var current = "";
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var h = e.target.querySelector(".part-head h2");
        var name = h ? h.textContent : "";
        if (!name || name === current) return;
        current = name;
        mark.classList.add("moving");
        setTimeout(function () { here.textContent = name; mark.classList.remove("moving"); }, still ? 0 : 300);
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    d.querySelectorAll(".part").forEach(function (s) { spy.observe(s); });
  }

  /* ---------- 墨迹：读到时才洇定 ---------- */
  if (!still && "IntersectionObserver" in window) {
    var ink = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("seen"); ink.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -12% 0px" });
    d.querySelectorAll(".front .face-body p, .verso-only .face-body p, .verso-only .face-body li, .sayings blockquote, .qa-a p").forEach(function (el) {
      if (el.getBoundingClientRect().top < innerHeight) return;   // 第一屏保持原样
      el.classList.add("ink-in");
      ink.observe(el);
    });
  }

  /* ---------- 何止：一笔一笔往上添 ---------- */
  var tally = d.querySelector("[data-tally]");
  if (tally) {
    var STROKES = ["M6 6 H34", "M20 6 V34", "M20 19 H30", "M10 20 V34", "M4 34 H36"];
    var svg = tally.querySelector("svg"), num = d.querySelector("[data-tally-n]"), note = d.querySelector("[data-tally-p]");
    var n = svg.querySelectorAll("path").length;
    var words = ["", "", "", "", "", "", "", "", "八次。", "九次。", "十次，两个“正”字写满了。", "还是“何止”。"];
    tally.addEventListener("click", function () {
      var c = Math.floor(n / 5), s = n % 5;
      var p = d.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", STROKES[s]);
      p.setAttribute("transform", "translate(" + c * 44 + " 0)");
      if (!still) p.setAttribute("class", "new");
      svg.appendChild(p);
      n++;
      svg.setAttribute("viewBox", "0 0 " + Math.ceil(n / 5) * 44 + " 40");
      num.textContent = n;
      tally.setAttribute("aria-label", "再添一笔，现在是" + n + "次");
      note.textContent = n < words.length ? words[n] : (n % 5 === 0 ? "又写满一个“正”，还是数不过来。" : "数不过来了。");
    });
  }
  /* ---------- 相片：点开时，从纸上揭下来 ---------- */
  var photos = d.querySelectorAll("[data-photo]");
  if (photos.length && typeof HTMLDialogElement === "function") {
    var box = d.createElement("dialog");
    box.className = "lightbox";
    box.setAttribute("aria-label", "照片");
    box.innerHTML = '<img alt=""><p></p>';
    d.body.appendChild(box);
    var bImg = box.querySelector("img"), bCap = box.querySelector("p");
    photos.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var img = a.querySelector("img");
        bImg.src = a.getAttribute("href");
        bImg.alt = img.alt;
        bCap.textContent = img.alt;
        box.showModal();
      });
    });
    box.addEventListener("click", function () { box.close(); });
  }
})();
