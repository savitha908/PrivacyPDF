/* PrivacyPDF — client-side PDF utilities. PDF bytes are not sent to a PrivacyPDF backend. */
(() => {
  const { PDFDocument } = PDFLib;
  const workspace = document.querySelector('#workspace');
  const title = document.querySelector('#workspace-title');
  const uploadTitle = document.querySelector('#upload-title');
  const uploadDescription = document.querySelector('#upload-description');
  const input = document.querySelector('#pdf-input');
  const fileList = document.querySelector('#file-list');
  const options = document.querySelector('#tool-options');
  const processButton = document.querySelector('#process-button');
  const message = document.querySelector('#message');
  const dropZone = document.querySelector('#drop-zone');
  let activeTool = 'merge';
  let selectedFiles = [];

  const toolNames = { merge: 'Merge PDF', extract: 'Extract pages', metadata: 'Metadata cleaner', inspect: 'PDF inspector' };
  const toolHelp = {
    merge: ['Select two or more PDFs', 'Choose files in the order you want them merged.'],
    extract: ['Select a PDF', 'Enter page numbers or ranges, for example: 1, 3-5, 8.'],
    metadata: ['Select a PDF', 'Inspect and remove common PDF metadata fields.'],
    inspect: ['Select a PDF', 'View page count, file size, and common metadata.']
  };

  function openTool(tool) {
    activeTool = tool;
    selectedFiles = [];
    title.textContent = toolNames[tool];
    uploadTitle.textContent = toolHelp[tool][0];
    uploadDescription.textContent = toolHelp[tool][1];
    input.multiple = tool === 'merge';
    input.value = '';
    fileList.innerHTML = '';
    fileList.hidden = true;
    options.innerHTML = '';
    options.hidden = tool !== 'extract';
    if (tool === 'extract') {
      options.innerHTML = '<label for="page-range">Pages to extract</label><input id="page-range" type="text" placeholder="Example: 1, 3-5, 8" autocomplete="off">';
    }
    message.textContent = '';
    processButton.textContent = tool === 'inspect' ? 'Inspect PDF' : tool === 'metadata' ? 'Clean metadata' : tool === 'extract' ? 'Extract pages' : 'Merge PDFs';
    processButton.disabled = true;
    workspace.hidden = false;
    workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => openTool(button.dataset.open)));
  document.querySelector('#close-workspace').addEventListener('click', () => { workspace.hidden = true; });
  input.addEventListener('change', () => {
    selectedFiles = Array.from(input.files || []);
    renderFiles();
    processButton.disabled = selectedFiles.length === 0 || (activeTool === 'merge' && selectedFiles.length < 2);
    message.textContent = selectedFiles.length ? `${selectedFiles.length} file(s) selected` : '';
  });

  function renderFiles() {
    fileList.innerHTML = '';
    fileList.hidden = selectedFiles.length === 0;
    selectedFiles.forEach(file => {
      const row = document.createElement('div');
      row.className = 'file-item';
      const name = document.createElement('span'); name.textContent = file.name;
      const size = document.createElement('span'); size.textContent = formatBytes(file.size);
      row.append(name, size); fileList.append(row);
    });
  }
  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  function download(bytes, filename) {
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = filename;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function safeBase(name) { return name.replace(/\.pdf$/i, '').replace(/[^a-z0-9_-]+/gi, '_').slice(0, 60) || 'document'; }
  function parsePages(spec, pageCount) {
    const pages = new Set();
    for (const part of spec.split(',').map(s => s.trim()).filter(Boolean)) {
      const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!match) throw new Error(`Invalid page range: ${part}`);
      const start = Number(match[1]); const end = Number(match[2] || match[1]);
      if (start < 1 || end < start || end > pageCount) throw new Error(`Page range ${part} is outside 1–${pageCount}.`);
      for (let page = start; page <= end; page++) pages.add(page - 1);
    }
    if (!pages.size) throw new Error('Enter at least one page number.');
    return [...pages].sort((a, b) => a - b);
  }

  processButton.addEventListener('click', async () => {
    if (!selectedFiles.length) return;
    processButton.disabled = true;
    message.textContent = 'Processing locally…';
    try {
      if (activeTool === 'merge') {
        const merged = await PDFDocument.create();
        for (const file of selectedFiles) {
          const source = await PDFDocument.load(await file.arrayBuffer());
          const pages = await merged.copyPages(source, source.getPageIndices());
          pages.forEach(page => merged.addPage(page));
        }
        download(await merged.save(), 'privacypdf_merged.pdf');
        message.textContent = 'Merged PDF created. Check your downloads.';
      } else {
        const file = selectedFiles[0];
        const pdf = await PDFDocument.load(await file.arrayBuffer());
        if (activeTool === 'inspect') {
          const meta = pdf.getTitle() || '(not set)';
          const details = [
            `File: ${file.name}`, `Size: ${formatBytes(file.size)}`,
            `Pages: ${pdf.getPageCount()}`, `Title: ${meta}`,
            `Author: ${pdf.getAuthor() || '(not set)'}`,
            `Subject: ${pdf.getSubject() || '(not set)'}`,
            `Keywords: ${pdf.getKeywords() || '(not set)'}`,
            `Creator: ${pdf.getCreator() || '(not set)'}`,
            `Producer: ${pdf.getProducer() || '(not set)'}`
          ];
          message.textContent = details.join('  |  ');
        } else if (activeTool === 'metadata') {
          pdf.setTitle(''); pdf.setAuthor(''); pdf.setSubject(''); pdf.setKeywords([]); pdf.setCreator(''); pdf.setProducer('');
          download(await pdf.save(), `${safeBase(file.name)}_metadata_cleaned.pdf`);
          message.textContent = 'Common metadata fields cleared. Review the output before sharing.';
        } else if (activeTool === 'extract') {
          const spec = document.querySelector('#page-range').value;
          const pageIndices = parsePages(spec, pdf.getPageCount());
          const result = await PDFDocument.create();
          const pages = await result.copyPages(pdf, pageIndices);
          pages.forEach(page => result.addPage(page));
          download(await result.save(), `${safeBase(file.name)}_pages.pdf`);
          message.textContent = `Extracted ${pages.length} page(s). Check your downloads.`;
        }
      }
    } catch (error) {
      message.textContent = error?.message || 'Could not process this PDF. It may be encrypted or unsupported.';
    } finally {
      processButton.disabled = false;
    }
  });

  // Drag-and-drop support for PDFs.
  ['dragenter', 'dragover'].forEach(eventName => dropZone.addEventListener(eventName, event => { event.preventDefault(); dropZone.classList.add('dragging'); }));
  ['dragleave', 'drop'].forEach(eventName => dropZone.addEventListener(eventName, event => { event.preventDefault(); dropZone.classList.remove('dragging'); }));
  dropZone.addEventListener('drop', event => {
    const files = Array.from(event.dataTransfer.files || []).filter(file => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'));
    if (files.length) {
      const transfer = new DataTransfer(); files.forEach(file => transfer.items.add(file)); input.files = transfer.files; input.dispatchEvent(new Event('change'));
    }
  });
})();
