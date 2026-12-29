export function sequentialCode(prefix: string) {
  const stamp = new Date();
  const y = stamp.getFullYear();
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `${prefix}-${y}-${rand}${stamp.getTime().toString().slice(-4)}`;
}

export function studentCode() {
  return sequentialCode('ST');
}

export function staffCode() {
  return sequentialCode('TC');
}

export function linkPin() {
  return String(Math.floor(100000 + Math.random() * 900000));
}
