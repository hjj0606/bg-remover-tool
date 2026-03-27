// 全局变量
let bgRemovalModel = null;
let currentImage = null;
let processedImageUrl = null;

// DOM 元素
const elements = {
    uploadContainer: document.getElementById('uploadContainer'),
    fileInput: document.getElementById('fileInput'),
    uploadBtn: document.getElementById('uploadBtn'),
    processSection: document.getElementById('processSection'),
    originalImage: document.getElementById('originalImage'),
    processedImage: document.getElementById('processedImage'),
    removeBgBtn: document.getElementById('removeBgBtn'),
    resetBtn: document.getElementById('resetBtn'),
    downloadSection: document.getElementById('downloadSection'),
    downloadBtn: document.getElementById('downloadBtn'),
    loadingSection: document.getElementById('loadingSection'),
    errorSection: document.getElementById('errorSection'),
    errorMessage: document.getElementById('errorMessage'),
    retryBtn: document.getElementById('retryBtn')
};

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
});

// 事件监听器初始化
function initializeEventListeners() {
    // 上传事件
    elements.uploadBtn.addEventListener('click', handleFileSelect);
    elements.fileInput.addEventListener('change', handleFileChange);
    elements.uploadContainer.addEventListener('dragover', handleDragOver);
    elements.uploadContainer.addEventListener('dragleave', handleDragLeave);
    elements.uploadContainer.addEventListener('drop', handleDrop);

    // 处理事件
    elements.removeBgBtn.addEventListener('click', removeBackground);
    elements.resetBtn.addEventListener('click', reset);
    elements.downloadBtn.addEventListener('click', downloadImage);
    elements.retryBtn.addEventListener('click', removeBackground);
}

// 处理文件选择
function handleFileSelect() {
    elements.fileInput.click();
}

// 处理文件变化
function handleFileChange(event) {
    const file = event.target.files[0];
    if (file) {
        processFile(file);
    }
}

// 处理拖拽上传
function handleDragOver(event) {
    event.preventDefault();
    elements.uploadContainer.classList.add('drag-over');
}

function handleDragLeave(event) {
    event.preventDefault();
    elements.uploadContainer.classList.remove('drag-over');
}

function handleDrop(event) {
    event.preventDefault();
    elements.uploadContainer.classList.remove('drag-over');

    const files = event.dataTransfer.files;
    if (files.length > 0) {
        processFile(files[0]);
    }
}

// 处理文件
function processFile(file) {
    // 验证文件类型
    if (!isValidImageFile(file)) {
        showError('请选择有效的图片文件 (JPG/PNG/WEBP)');
        return;
    }

    // 验证文件大小
    if (file.size > 10 * 1024 * 1024) {
        showError('文件大小不能超过 10MB');
        return;
    }

    // 读取文件
    const reader = new FileReader();
    reader.onload = (e) => {
        currentImage = e.target.result;
        elements.originalImage.src = currentImage;
        elements.processedImage.src = '';
        elements.processedImage.style.display = 'none';

        // 显示处理区域
        elements.uploadContainer.style.display = 'none';
        elements.processSection.style.display = 'block';
        elements.downloadSection.style.display = 'none';
    };
    reader.readAsDataURL(file);
}

// 验证文件类型
function isValidImageFile(file) {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    return validTypes.includes(file.type);
}

// 加载 AI 模型
async function loadModel() {
    if (bgRemovalModel) {
        return bgRemovalModel;
    }

    try {
        elements.loadingSection.style.display = 'flex';
        elements.processSection.style.display = 'none';

        // 加载 @imgly/background-removal 模型
        const { createBackgroundRemoval } = window.imgly;
        bgRemovalModel = await createBackgroundRemoval({
            model: 'u2net',
            wasmPath: 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.4.1/dist/'
        });

        elements.loadingSection.style.display = 'none';
        elements.processSection.style.display = 'block';

        return bgRemovalModel;
    } catch (error) {
        console.error('模型加载失败:', error);
        elements.loadingSection.style.display = 'none';
        elements.processSection.style.display = 'block';
        showError('AI 模型加载失败，请检查网络连接');
        return null;
    }
}

// 去除背景
async function removeBackground() {
    if (!currentImage) {
        return;
    }

    // 加载模型
    const model = await loadModel();
    if (!model) {
        return;
    }

    // 显示加载状态
    showLoadingState();

    try {
        // 获取原始图片
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = currentImage;

        await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
        });

        // 处理图片
        const canvas = await model.remove(img);

        // 转换为 PNG 数据 URL
        processedImageUrl = canvas.toDataURL('image/png');
        elements.processedImage.src = processedImageUrl;
        elements.processedImage.style.display = 'block';

        // 显示下载区域
        elements.downloadSection.style.display = 'block';
        hideLoadingState();
    } catch (error) {
        console.error('处理失败:', error);
        hideLoadingState();
        showError('图片处理失败，请重试');
    }
}

// 显示加载状态
function showLoadingState() {
    elements.removeBgBtn.disabled = true;
    elements.removeBgBtn.querySelector('.btn-text').style.display = 'none';
    elements.removeBgBtn.querySelector('.btn-loading').style.display = 'inline';
}

// 隐藏加载状态
function hideLoadingState() {
    elements.removeBgBtn.disabled = false;
    elements.removeBgBtn.querySelector('.btn-text').style.display = 'inline';
    elements.removeBgBtn.querySelector('.btn-loading').style.display = 'none';
}

// 重新上传
function reset() {
    elements.processSection.style.display = 'none';
    elements.uploadContainer.style.display = 'block';
    elements.downloadSection.style.display = 'none';
    elements.errorSection.style.display = 'none';
    elements.fileInput.value = '';
    currentImage = null;
    processedImageUrl = null;
}

// 下载图片
function downloadImage() {
    if (!processedImageUrl) {
        return;
    }

    const link = document.createElement('a');
    link.href = processedImageUrl;
    link.download = `processed_${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// 显示错误信息
function showError(message) {
    elements.errorMessage.textContent = message;
    elements.errorSection.style.display = 'block';
}

// 隐藏错误信息
function hideError() {
    elements.errorSection.style.display = 'none';
}