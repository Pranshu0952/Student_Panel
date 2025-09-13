// Example using a Mongoose schema
const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  // your schema definition here
  title: String,
  dueDate: Date,
});

module.exports = mongoose.model('Assignment', assignmentSchema);