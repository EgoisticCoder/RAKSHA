// Polyfill DOMException for Hermes/React Native environment compatibility
if (typeof globalThis.DOMException === 'undefined') {
  class DOMException extends Error {
    constructor(message, name) {
      super(message);
      this.name = name || 'Error';
      this.code = 0;
    }
  }
  globalThis.DOMException = DOMException;
}
