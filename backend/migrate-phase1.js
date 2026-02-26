/**
 * One-time migration script
 * Copies records from Phase1FormDB.Phase1Form → internship-system.submissions
 * Run once: node migrate-phase1.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/database.js');
const Submission = require('./models/Submission.js');

async function migrate() {
  await connectDB();

  const existing = await Submission.countDocuments();
  if (existing > 0) {
    console.log(`Skipped: ${existing} submissions already exist. Migration already ran.`);
    process.exit(0);
  }

  const sourceDb = mongoose.connection.client.db('Phase1FormDB');
  const sourceDocs = await sourceDb.collection('Phase1Form').find().toArray();
  console.log(`Found ${sourceDocs.length} records in Phase1FormDB.Phase1Form`);

  let migrated = 0;
  for (const doc of sourceDocs) {
    await Submission.create({
      studentName:       doc.student_name             || '',
      studentId:         String(doc.student_id        || ''),
      programme:         doc.programme                || '',
      organization:      doc.organization_name        || '',
      website:           doc.organization_website     || '',
      position:          doc.position_title           || '',
      duration:          doc.internship_duration      || '',
      hoursPerWeek:      String(doc.working_hours     || ''),
      supervisorName:    doc.supervisor_name          || '',
      supervisorEmail:   doc.supervisor_email         || '',
      supervisorPhone:   String(doc.supervisor_phone  || ''),
      description:       doc.internship_description   || '',
      confirmNotStarted: !!doc.declaration_1,
      confirmCompliance: !!doc.declaration_2,
      status: 'Pending',
    });
    migrated++;
    console.log(`  [${migrated}] ${doc.student_name} — ${doc.organization_name}`);
  }

  const total = await Submission.countDocuments();
  console.log(`\nDone. Migrated: ${migrated} | Total in submissions: ${total}`);
  process.exit(0);
}

migrate().catch(e => {
  console.error('[MIGRATION ERROR]', e.message);
  process.exit(1);
});
