document.querySelectorAll('.image-comparison').forEach((figure) => {
  const layers = figure.querySelectorAll('.ic-layer');
  const tools = figure.querySelector('.ic-tools');
  const [left, right] = tools.querySelectorAll('select');
  const range = figure.querySelector('.ic-range');

  function moveDivider() {
    const position = range.valueAsNumber;
    figure.style.setProperty('--ic-split', position + '%');
    range.setAttribute('aria-valuetext',
      position + '% ' + left.selectedOptions[0].text + ' on the left, ' +
      (100 - position) + '% ' + right.selectedOptions[0].text + ' on the right');
  }

  let lastPair;
  function showLayers() {
    lastPair = [left.value, right.value];
    layers.forEach((layer, index) => {
      layer.hidden = index !== left.selectedIndex && index !== right.selectedIndex;
      layer.classList.toggle('ic-left', index === left.selectedIndex);
    });
    figure.querySelectorAll('.ic-labels span').forEach((label, index) => {
      label.textContent = [left, right][index].selectedOptions[0].text;
    });
    moveDivider();
  }

  // Selecting the opposite side's image also swaps the pair.
  function swapImages() {
    [left.value, right.value] = [right.value, left.value];
    showLayers();
  }

  [left, right].forEach((select, index) => {
    select.selectedIndex = index;
    select.addEventListener('change', () => {
      if (left.value === right.value) {
        const other = select === left ? right : left;
        other.value = lastPair[index];
      }
      showLayers();
    });
  });
  tools.querySelector('button').addEventListener('click', swapImages);
  range.addEventListener('input', moveDivider);
  showLayers();
  tools.hidden = false;
  range.hidden = false;
  figure.classList.add('ic-ready');
});
