export function openRecordPreview(input: { institution: string; type: string; fields: { label: string; value: string }[] }): boolean {
  const preview = window.open('', '_blank');
  if (!preview) return false;
  preview.opener = null;
  const doc = preview.document;
  doc.documentElement.lang = document.documentElement.lang || 'en';
  doc.documentElement.dir = document.documentElement.dir || 'ltr';
  doc.title = `${input.type} | ${input.institution}`;
  const style = doc.createElement('style');
  style.textContent = `
    :root { font: 16px Georgia, serif; color: #1c1917; }
    body { margin: 2rem auto; max-width: 48rem; padding: 0 1.5rem; }
    header { border-bottom: 2px solid #a05a3c; margin-bottom: 1.5rem; padding-bottom: 1rem; }
    h1 { margin: .25rem 0; }
    dl { margin: 0; }
    dt { color: #57534e; font: 600 0.8rem system-ui, sans-serif; text-transform: uppercase; }
    dd { margin: .25rem 0 1rem; overflow-wrap: anywhere; white-space: pre-wrap; }
    dl > div { break-inside: avoid; }
    button { padding: .5rem 1rem; font: inherit; }
    @media print {
      body { margin: 0; max-width: none; padding: 0; }
      button { display: none; }
    }
    @page { margin: 20mm; }
  `;
  doc.head.append(style);
  const text = (tag: string, value: string) => {
    const node = doc.createElement(tag);
    node.textContent = value;
    return node;
  };
  const header = doc.createElement('header');
  header.append(text('p', input.institution), text('h1', input.type));
  const details = doc.createElement('dl');
  for (const field of input.fields.filter((item) => item.value)) {
    const row = doc.createElement('div');
    row.append(text('dt', field.label), text('dd', field.value));
    details.append(row);
  }
  const button = text('button', 'Print');
  button.addEventListener('click', () => preview.print());
  const main = doc.createElement('main');
  main.append(header, details);
  doc.body.replaceChildren(main, button);
  return true;
}
