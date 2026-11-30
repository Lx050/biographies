/* 正反叶与人称镜。没有脚本时，正反两面上下排，文字全部可读。 */
(function () {
  var d = document, root = d.documentElement;
  root.classList.add("js");
  var KEY = "cc-diary-person";

  function setFace(leaf, toBack) {
    var front = leaf.querySelector(".front"), back = leaf.querySelector(".back");
    if (!front || !back) return;
    leaf.classList.toggle("is-back", toBack);
    front.setAttribute("aria-hidden", toBack ? "true" : "false");
    back.setAttribute("aria-hidden", toBack ? "false" : "true");
    front.inert = toBack;
    back.inert = !toBack;
  }

  var leaves = d.querySelectorAll(".leaf");
  leaves.forEach(function (leaf) {
    setFace(leaf, false);
    leaf.addEventListener("animationend", function () { leaf.classList.remove("turning"); });
  });

  d.querySelectorAll("[data-flip]").forEach(function (btn) {
    btn.hidden = false;
    btn.addEventListener("click", function () {
      var leaf = btn.closest(".leaf"), toBack = !leaf.classList.contains("is-back");
      setFace(leaf, toBack);
      leaf.classList.remove("turning"); void leaf.offsetWidth; leaf.classList.add("turning");
      var next = leaf.querySelector(toBack ? ".back [data-flip]" : ".front [data-flip]");
      if (next) next.focus({ preventScroll: true });
    });
  });

  var bar = d.querySelector(".toolbar");
  if (bar) bar.hidden = false;

  var all = d.querySelector("[data-flip-all]");
  if (all) all.addEventListener("click", function () {
    var toBack = all.getAttribute("aria-pressed") !== "true";
    all.setAttribute("aria-pressed", toBack ? "true" : "false");
    all.firstChild.nodeValue = toBack ? "全部翻回正面" : "全部翻到背面";
    leaves.forEach(function (leaf) { setFace(leaf, toBack); });
  });

  var pr = d.querySelectorAll(".pr"), seg = d.querySelectorAll("[data-person]");
  function setPerson(p) {
    pr.forEach(function (s) { s.textContent = p === "3" ? s.dataset.t : s.dataset.s; });
    seg.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.person === p ? "true" : "false"); });
    try { localStorage.setItem(KEY, p); } catch (e) {}
  }
  seg.forEach(function (b) { b.addEventListener("click", function () { setPerson(b.dataset.person); }); });
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved === "3") setPerson("3");
})();
