'use strict';

// Move a group of rows into view, leaving context after the active statement.
function revealAnimationCodeRow(row) {
  const viewport = document.querySelector('.code-panel-body');
  if (!row) {
    viewport.scrollTop = 0;
    return;
  }
  const bounds = row.getBoundingClientRect();
  const top = viewport.getBoundingClientRect().top + viewport.clientTop;
  const bottom = top + viewport.clientHeight;
  if (bounds.bottom > bottom - 12 || bounds.top < top + 12) {
    const rowTop = viewport.scrollTop + bounds.top - top;
    viewport.scrollTop = Math.max(0, rowTop - Math.floor(viewport.clientHeight * 0.3));
  }
}
