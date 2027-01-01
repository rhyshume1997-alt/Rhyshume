(function () {
  var bar = document.querySelector(".sticky");
  var end = document.getElementById("final-actions");
  if (bar && end && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      bar.hidden = entries[0].isIntersecting;
    }, { threshold: 0.35 });
    io.observe(end);
  }
})();
