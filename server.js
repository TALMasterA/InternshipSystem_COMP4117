const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();

// 中間件
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'dist')));

// 確保上傳目錄存在
const uploadsDir = path.join(__dirname, 'uploads');
const contractsDir = path.join(uploadsDir, 'contracts');
const documentsDir = path.join(uploadsDir, 'documents');

if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
if (!fs.existsSync(contractsDir)) fs.mkdirSync(contractsDir);
if (!fs.existsSync(documentsDir)) fs.mkdirSync(documentsDir);

// 文件上傳配置
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (req.path === '/api/submit-contract') {
            cb(null, contractsDir);
        } else {
            cb(null, documentsDir);
        }
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
        if (req.path === '/api/submit-contract' && file.mimetype !== 'application/pdf') {
            return cb(new Error('Only PDF files are allowed for contracts'));
        }
        cb(null, true);
    }
});

// 簡單的使用者資料庫模擬
const users = [
    { email: 'po@example.com', password: 'password123', role: 'po' },
    { email: 'student@example.com', password: 'password123', role: 'student' }
];

// 登錄 API
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' });
    }
    
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        res.json({ success: true, role: user.role });
    } else {
        res.status(401).json({ error: 'Invalid credentials' });
    }
});

// 實習表單提交 API
app.post('/api/submit-internship-form', upload.single('file'), (req, res) => {
    try {
        const formData = JSON.parse(req.body.data);
        
        // 這裡可以添加數據驗證和儲存邏輯
        console.log('Form submitted:', formData);
        if (req.file) {
            console.log('File uploaded:', req.file.filename);
        }
        
        res.json({ success: true, message: 'Form submitted successfully' });
    } catch (error) {
        console.error('Error submitting form:', error);
        res.status(500).json({ error: 'Failed to submit form' });
    }
});

// 合同提交 API
app.post('/api/submit-contract', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }
    
    console.log('Contract uploaded:', req.file.filename);
    res.json({ success: true, message: 'Contract uploaded successfully' });
});

// 獲取提交列表 API (PO Dashboard)
app.get('/api/submissions', (req, res) => {
    // 模擬數據
    const submissions = [
        {
            id: 1,
            student: 'John Doe',
            organization: 'Tech Corp',
            position: 'Software Engineer',
            status: 'Pending'
        },
        {
            id: 2,
            student: 'Jane Smith',
            organization: 'Finance Inc',
            position: 'Financial Analyst',
            status: 'Approved'
        }
    ];
    
    res.json(submissions);
});

// 獲取合同列表 API (PO Dashboard Phase 2)
app.get('/api/contracts', (req, res) => {
    // 模擬數據
    const contracts = [
        {
            id: 1,
            studentName: 'John Doe',
            studentId: 'S1234567',
            fileName: 'contract_signed_john.pdf',
            fileUrl: '/uploads/contracts/contract_signed_john.pdf',
            status: 'Pending Review'
        }
    ];
    
    res.json(contracts);
});

// 靜態文件服務
app.use('/uploads', express.static(uploadsDir));

// SPA 路由
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// 錯誤處理
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File too large' });
        }
    }
    res.status(500).json({ error: error.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
