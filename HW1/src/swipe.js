export function getSwipeAction(deltaX, deltaY) {
  if (Math.abs(deltaX) < 64 || Math.abs(deltaX) <= Math.abs(deltaY)) return null;
  return deltaX > 0 ? 'right' : 'left';
}
