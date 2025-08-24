let uploadedImages = [];
const fileInput = document.getElementById('image-upload');
const uploadArea = document.getElementById('upload-area');
const previewArea = document.getElementById('image-preview-area');
const emptyState = document.getElementById('empty-state');
const orderAlert = document.getElementById('order-alert');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const progressContainer = document.getElementById('progress-container');

uploadArea.addEventListener('click', () => fileInput.click());
uploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  handleFiles(e.dataTransfer.files);
});
uploadArea.addEventListener('dragover', (e) => e.preventDefault());
fileInput.addEventListener('change', (e) => handleFiles(e.target.files));

function handleFiles(files) {
  emptyState.style.display = 'none';
  [...files].forEach(file => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        uploadedImages.push({ name: file.name, src: e.target.result, width: img.width, height: img.height });
        renderImages();
        checkOrder();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderImages() {
  previewArea.innerHTML = '';
  uploadedImages.forEach((img, index) => {
    const div = document.createElement('div');
    div.className = 'image-item';
    div.innerHTML = `
      <img src="${img.src}" />
      <div class="filename">${img.name}</div>
    `;
    previewArea.appendChild(div);
  });
  initSortable();
}

function initSortable() {
  new Sortable(previewArea, {
    animation: 150,
    onEnd: checkOrder
  });
}

function checkOrder() {
  const names = uploadedImages.map(i => i.name);
  const sorted = [...names].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const isOrdered = names.every((n, i) => n === sorted[i]);
  orderAlert.style.display = isOrdered ? 'none' : 'block';
}

document.getElementById('auto-sort').addEventListener('click', () => {
  uploadedImages.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  renderImages();
  checkOrder();
});

document.getElementById('reverse-order').addEventListener('click', () => {
  uploadedImages.reverse();
  renderImages();
  checkOrder();
});

document.getElementById('clear-all').addEventListener('click', () => {
  uploadedImages = [];
  previewArea.innerHTML = '';
  emptyState.style.display = 'block';
});

document.getElementById('generate-pdf').addEventListener('click', async () => {
  if (uploadedImages.length === 0) return alert('请先上传图片');
  progressContainer.style.display = 'flex';
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: document.getElementById('orientation').value,
    unit: 'mm',
    format: document.getElementById('page-size').value
  });
  const margin = parseInt(document.getElementById('margin-range').value);
  const fit = document.getElementById('image-fit').value;
  const quality = parseInt(document.getElementById('quality-range').value);
  const filename = document.getElementById('filename').value || '漫画';

  for (let i = 0; i < uploadedImages.length; i++) {
    const img = uploadedImages[i];
    const pageWidth = doc.internal.pageSize.getWidth() - 2 * margin;
    const pageHeight = doc.internal.pageSize.getHeight() - 2 * margin;
    const ratio = Math.min(pageWidth / img.width, pageHeight / img.height);
    const width = fit === 'fill' ? pageWidth : img.width * ratio * 0.264583;
    const height = fit === 'fill' ? pageHeight : img.height * ratio * 0.264583;
    const x = margin + (pageWidth - width) / 2;
    const y = margin + (pageHeight - height) / 2;

    doc.addImage(img.src, 'JPEG', x, y, width, height, undefined, quality >= 90 ? 'NONE' : 'FAST');
    if (i < uploadedImages.length - 1) doc.addPage();

    progressBar.style.width = `${((i + 1) / uploadedImages.length) * 100}%`;
    progressText.textContent = `${i + 1}/${uploadedImages.length}`;
    await new Promise(res => setTimeout(res, 0));
  }

  doc.save(`${filename}.pdf`);
  progressContainer.style.display = 'none';
});

document.getElementById('generate-preview').addEventListener('click', () => {
  alert('预览功能已集成在主界面中，上传图片后即可查看顺序和布局。');
});

document.getElementById('close-preview').addEventListener('click', () => {
  document.getElementById('pdf-section').style.display = 'none';
});

document.getElementById('fix-order').addEventListener('click', () => {
  document.getElementById('auto-sort').click();
});

document.getElementById('cancel-process').addEventListener('click', () => {
  location.reload(); // 简单粗暴
});
