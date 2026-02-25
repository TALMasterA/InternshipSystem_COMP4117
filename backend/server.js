const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const PDFDocument = require('pdfkit');

const app = express();

// 中間件
app.use(cors());
app.use(express.json());
// Serve static files from the public folder (dev) or dist (if you build)
const publicDir = path.join(__dirname, 'public');
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
} else {
    app.use(express.static(publicDir));
}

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
    { email: 'student@example.com', password: 'password123', role: 'student' },
    // Admin account for programme office / administrative tasks
    { email: 'admin@example.com', password: 'admin123', role: 'admin' }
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
        // create new submission id
        const ids = Object.keys(submissionsStore).map(k => parseInt(k,10));
        const newId = ids.length ? Math.max(...ids) + 1 : 1;
        const submission = {
            id: newId,
            studentName: formData.fullName || '',
            studentId: formData.studentId || '',
            organization: formData.organizationName || '',
            position: formData.positionTitle || '',
            duration: formData.duration || '',
            validationChecklist: [],
            status: 'Pending',
            teacherApproval: null,
            teacherMessage: '',
            submittedAt: new Date().toISOString()
        };
        if (req.file) submission.uploadedFile = req.file.filename;
        submissionsStore[newId] = submission;
        saveSubmissionsToFile();

        res.json({ success: true, message: 'Form submitted successfully', submissionId: newId });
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
    // Return submissions from in-memory store
    const list = Object.values(submissionsStore).map(s => ({
        id: s.id,
        student: s.studentName,
        organization: s.organization,
        position: s.position,
        status: s.status || 'Pending'
    }));
    res.json(list);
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

// In-memory submissions store (simple)
// Persistent submissions store (saved to data/submissions.json)
const dataDir = path.join(__dirname, 'data');
const dataFile = path.join(dataDir, 'submissions.json');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

let submissionsStore = {};
try {
    if (fs.existsSync(dataFile)) {
        const raw = fs.readFileSync(dataFile, 'utf8');
        submissionsStore = JSON.parse(raw) || {};
    }
} catch (err) {
    console.error('Failed to load submissions store:', err);
    submissionsStore = {};
}

// ensure at least one sample entry
if (Object.keys(submissionsStore).length === 0) {
    submissionsStore = {
        1: {
            id: 1,
            studentName: 'John Doe',
            studentId: 'S1234567',
            organization: 'Tech Corp',
            position: 'Software Engineer',
            duration: 'June - August 2024',
            validationChecklist: [
                'Internship aligns with HSWB3005 objectives',
                'Sufficient detail for academic assessment',
                'Start date confirmed - not started yet'
            ],
            status: 'Pending',
            teacherApproval: null,
            teacherMessage: ''
        }
    };
}

function saveSubmissionsToFile() {
    try {
        fs.writeFileSync(dataFile, JSON.stringify(submissionsStore, null, 2), 'utf8');
    } catch (err) {
        console.error('Failed to save submissions:', err);
    }
}

// Get single submission
app.get('/api/submission/:id', (req, res) => {
    const id = req.params.id;
    const s = submissionsStore[id];
    if (!s) return res.status(404).json({ error: 'Submission not found' });
    res.json(s);
});

// Update approval and message for a submission
app.post('/api/submission/:id/approval', (req, res) => {
    const id = req.params.id;
    const s = submissionsStore[id];
    if (!s) return res.status(404).json({ error: 'Submission not found' });

    const { approval, message } = req.body;
    if (approval && !['approved','rejected','pending'].includes(approval)) {
        return res.status(400).json({ error: 'Invalid approval value' });
    }

    s.teacherApproval = approval === 'pending' ? null : approval;
    s.teacherMessage = message || '';
    // Optionally update status
    s.status = approval === 'approved' ? 'Approved' : (approval === 'rejected' ? 'Rejected' : 'Pending');

    // persist
    saveSubmissionsToFile();

    res.json({ success: true, submission: s });
});

// Download submission as CSV
app.get('/api/submission/:id/download/csv', (req, res) => {
    const id = req.params.id;
    const s = submissionsStore[id];
    if (!s) return res.status(404).json({ error: 'Submission not found' });

    const rows = [
        ['Student Name', s.studentName],
        ['Student ID', s.studentId],
        ['Organization', s.organization],
        ['Position', s.position],
        ['Duration', s.duration],
        ['Status', s.status || 'Pending'],
        ['Teacher Approval', s.teacherApproval || 'pending'],
        ['Teacher Message', s.teacherMessage || '']
    ];

    const csvContent = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="submission_${s.studentId || id}.csv"`);
    res.send(csvContent);
});

// Download submission as PDF
app.get('/api/submission/:id/download/pdf', (req, res) => {
    const id = req.params.id;
    const s = submissionsStore[id];
    if (!s) return res.status(404).json({ error: 'Submission not found' });

    const doc = new PDFDocument({ margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="submission_${s.studentId || id}.pdf"`);
    doc.pipe(res);

    doc.fontSize(18).text('Internship Submission', { align: 'left' });
    doc.moveDown();

    doc.fontSize(12).text(`Student: ${s.studentName} (${s.studentId})`);
    doc.text(`Organization: ${s.organization}`);
    doc.text(`Position: ${s.position}`);
    doc.text(`Duration: ${s.duration}`);
    doc.moveDown();

    doc.fontSize(12).text('Validation Checklist:');
    (s.validationChecklist || []).forEach((it, idx) => {
        doc.text(`${idx + 1}. ${it}`);
    });
    doc.moveDown();

    doc.fontSize(12).text('Teacher / PO Decision:');
    doc.text(`Approval: ${s.teacherApproval || 'pending'}`);
    doc.text(`Message: ${s.teacherMessage || ''}`);

    doc.end();
});

// 靜態文件服務
app.use('/uploads', express.static(uploadsDir));

// Serve favicon if present, otherwise return 204 to avoid 500 errors in browser
app.get('/favicon.ico', (req, res) => {
    const favPath = path.join(publicDir, 'favicon.ico');
    if (fs.existsSync(favPath)) {
        return res.sendFile(favPath);
    }
    res.sendStatus(204);
});

// PDF 匯出 API
app.get('/api/export/applications/pdf', (req, res) => {
    try {
        const submissions = Object.values(submissionsStore);
        
        // 建立 PDF 文件
        const doc = new PDFDocument({ margin: 50 });
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=internship-applications.pdf');
        
        doc.pipe(res);
        
        // 標題
        doc.fontSize(20)
           .font('Helvetica-Bold')
           .text('Internship Applications Report', { align: 'center' });
        
        doc.moveDown();
        doc.fontSize(12)
           .font('Helvetica')
           .text(`Generated on: ${new Date().toLocaleDateString()}`, { align: 'center' });
        
        doc.moveDown(2);
        
        // 表格標題
        doc.fontSize(14)
           .font('Helvetica-Bold')
           .text('Applications Summary');
        
        doc.moveDown();
        
        // 統計資訊
        const statusCounts = submissions.reduce((counts, sub) => {
            counts[sub.status] = (counts[sub.status] || 0) + 1;
            return counts;
        }, {});
        
        doc.fontSize(12)
           .font('Helvetica')
           .text(`Total Applications: ${submissions.length}`)
           .text(`Pending: ${statusCounts.Pending || 0}`)
           .text(`Approved: ${statusCounts.Approved || 0}`)
           .text(`Rejected: ${statusCounts.Rejected || 0}`);
        
        doc.moveDown(2);
        
        // 應用詳情
        doc.fontSize(14)
           .font('Helvetica-Bold')
           .text('Application Details');
        
        doc.moveDown();
        
        submissions.forEach((submission, index) => {
            if (index > 0) doc.moveDown();
            
            doc.fontSize(12)
               .font('Helvetica-Bold')
               .text(`${index + 1}. ${submission.studentName} (${submission.studentId})`);
            
            doc.fontSize(11)
               .font('Helvetica')
               .text(`Organization: ${submission.organization}`)
               .text(`Position: ${submission.position}`)
               .text(`Duration: ${submission.duration || 'Not specified'}`)
               .text(`Status: ${submission.status}`)
               .text(`Submitted: ${submission.submittedAt || 'Not available'}`);
            
            if (submission.teacherMessage) {
                doc.text(`Teacher Comment: ${submission.teacherMessage}`);
            }
            
            // 分頁檢查
            if (doc.y > 700) {
                doc.addPage();
            }
        });
        
        doc.end();
        
    } catch (error) {
        console.error('PDF generation error:', error);
        res.status(500).json({ error: 'Failed to generate PDF' });
    }
});

// CSV 匯出 API
app.get('/api/export/applications/csv', (req, res) => {
    try {
        const submissions = Object.values(submissionsStore);
        
        // CSV 標題行
        const headers = [
            'ID',
            'Student Name',
            'Student ID',
            'Organization',
            'Position',
            'Duration',
            'Status',
            'Teacher Approval',
            'Teacher Message',
            'Submitted At'
        ];
        
        // CSV 數據行
        const csvRows = submissions.map(submission => {
            return [
                submission.id || '',
                `"${(submission.studentName || '').replace(/"/g, '""')}"`,
                submission.studentId || '',
                `"${(submission.organization || '').replace(/"/g, '""')}"`,
                `"${(submission.position || '').replace(/"/g, '""')}"`,
                `"${(submission.duration || '').replace(/"/g, '""')}"`,
                submission.status || '',
                submission.teacherApproval || '',
                `"${(submission.teacherMessage || '').replace(/"/g, '""')}"`,
                submission.submittedAt || ''
            ].join(',');
        });
        
        // 組合 CSV 內容
        const csvContent = [headers.join(','), ...csvRows].join('\n');
        
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename=internship-applications.csv');
        
        // 添加 BOM 以支援 Excel 中文顯示
        res.write('\uFEFF');
        res.end(csvContent);
        
    } catch (error) {
        console.error('CSV generation error:', error);
        res.status(500).json({ error: 'Failed to generate CSV' });
    }
});

// SPA 路由
app.get('*', (req, res) => {
    // Prefer built SPA in dist, fall back to public/index.html for dev
    const indexDist = path.join(distDir, 'index.html');
    const indexPublic = path.join(publicDir, 'index.html');
    if (fs.existsSync(indexDist)) {
        return res.sendFile(indexDist);
    }
    if (fs.existsSync(indexPublic)) {
        return res.sendFile(indexPublic);
    }
    res.status(404).send('Index file not found');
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

// Simple request logging for troubleshooting
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

const DEFAULT_PORT = parseInt(process.env.PORT, 10) || 5002;
// Try to listen on port, and if EADDRINUSE occurs try next port (up to attempts)
function startServer(port, attempt = 0, maxAttempts = 10) {
    const server = app.listen(port)
        .on('listening', () => {
            console.log(`Server running on http://localhost:${port}`);
        })
        .on('error', (err) => {
            if (err && err.code === 'EADDRINUSE' && attempt < maxAttempts) {
                const nextPort = port + 1;
                console.warn(`Port ${port} in use, trying ${nextPort} (attempt ${attempt + 1})`);
                // slight delay before retrying
                setTimeout(() => startServer(nextPort, attempt + 1, maxAttempts), 200);
            } else {
                console.error('Failed to start server:', err);
                process.exit(1);
            }
        });
    return server;
}

startServer(DEFAULT_PORT);
