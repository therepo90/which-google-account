/** Same structure as Google's page on 2027-01-01 (attributes and scripts trimmed), with made-up accounts. */
export function connectionsHtml(
  email: string,
  encodedAppNames: readonly string[],
  homePages: Readonly<Record<string, string>> | null = null,
): string {
  const rows = encodedAppNames.map(
    (name, index) =>
      `<a href="linkedapps/overview/ID${index}" class="umngff" jsshadow data-provider-index=${index}><span></span>` +
      `<div jsslot><div><div><img src="x" alt=""></div><div><div><div class="IlKlLe">${name}</div></div></div></div></div></a>`,
  );
  const entries = encodedAppNames.map((name) => {
    const home = homePages?.[name];
    return ['ID', home ? [name, null, 'icon', [`${home}/privacy`], null, home] : [name, null, 'icon'], null, [4], []];
  });
  const data = homePages
    ? `<script>AF_initDataCallback({key: 'ds:0', hash: '1', data:function(){return []}, sideChannel: {}});</script>` +
      `<script>AF_initDataCallback({key: 'ds:1', hash: '2', data:${JSON.stringify([entries])}, sideChannel: {}});</script>`
    : '';
  return (
    '<html><body><script>const text = "canvas (eve@example.com)";</script>' +
    `<a role="button" aria-label="Konto Google: Test User  &#10;(${email})" href="x"></a>${rows.join('')}${data}</body></html>`
  );
}

/** The page of one connected app, same source and date. */
export function appDetailsHtml(connectedAtSeconds: number, projectNumber = '1'): string {
  const data = [null, null, [[['ID', ['Canva']], [connectedAtSeconds], null, null, null, null, [[projectNumber, null, 'ID']]]]];
  return `<html><body><script>AF_initDataCallback({key: 'ds:0', hash: '1', data:${JSON.stringify(data)}, sideChannel: {}});</script></body></html>`;
}
