const intro = document.querySelector("#intro");
const levelSelect = document.querySelector("#level-select");
const startButton = document.querySelector("#start-button");
const backButton = document.querySelector("#back-button");

startButton.addEventListener("click", () => {
  intro.hidden = true;
  levelSelect.hidden = false;
  backButton.focus();
});

backButton.addEventListener("click", () => {
  levelSelect.hidden = true;
  intro.hidden = false;
  startButton.focus();
});
