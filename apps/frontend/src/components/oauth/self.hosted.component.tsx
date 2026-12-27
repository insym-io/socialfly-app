// Where the consent screen may send the browser after the server answers:
// the client's callback, a web or app (cursor://) address, never a scheme the
// browser would run on this page
export const consentRedirect = (url: string) => {
  try {
    return [
      'javascript:',
      'data:',
      'blob:',
      'file:',
      'vbscript:',
      'about:',
    ].includes(new URL(url).protocol)
      ? null
      : url;
  } catch {
    return null;
  }
};
