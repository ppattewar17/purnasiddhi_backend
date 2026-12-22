import LeadNote from '../models/LeadNote.js';
import LeadActivity from '../models/LeadActivity.js';
import PlotInterest from '../models/PlotInterest.js';

// @desc    Add note to lead
// @route   POST /api/admin/leads/:id/notes
// @access  Private/Admin
export const addLeadNote = async (req, res) => {
    try {
        const { noteType, content, outcome } = req.body;

        if (!noteType || !content) {
            return res.status(400).json({
                success: false,
                error: 'Note type and content are required'
            });
        }

        const lead = await PlotInterest.findById(req.params.id);

        if (!lead) {
            return res.status(404).json({
                success: false,
                error: 'Lead not found'
            });
        }

        const note = await LeadNote.create({
            leadId: lead._id,
            noteType,
            content,
            outcome,
            createdBy: req.user._id
        });

        // Update lastContactedAt if it's a communication note
        if (['CALL', 'EMAIL', 'WHATSAPP', 'SMS'].includes(noteType)) {
            lead.lastContactedAt = new Date();
            await lead.save();
        }

        // Create activity log
        await LeadActivity.create({
            leadId: lead._id,
            activityType: 'NOTE_ADDED',
            description: `${noteType} note added`,
            performedBy: req.user._id,
            metadata: {
                noteType,
                outcome
            }
        });

        const populatedNote = await LeadNote.findById(note._id)
            .populate('createdBy', 'fullName')
            .lean();

        res.status(201).json({
            success: true,
            message: 'Note added successfully',
            data: {
                note: populatedNote
            }
        });
    } catch (error) {
        console.error('Add Lead Note Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to add note'
        });
    }
};

// @desc    Get all notes for a lead
// @route   GET /api/admin/leads/:id/notes
// @access  Private/Admin
export const getLeadNotes = async (req, res) => {
    try {
        const notes = await LeadNote.find({ leadId: req.params.id })
            .populate('createdBy', 'fullName email')
            .sort({ createdAt: -1 })
            .lean();

        res.json({
            success: true,
            count: notes.length,
            data: {
                notes
            }
        });
    } catch (error) {
        console.error('Get Lead Notes Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch notes'
        });
    }
};

// @desc    Delete a note
// @route   DELETE /api/admin/leads/:id/notes/:noteId
// @access  Private/Admin
export const deleteLeadNote = async (req, res) => {
    try {
        const note = await LeadNote.findById(req.params.noteId);

        if (!note) {
            return res.status(404).json({
                success: false,
                error: 'Note not found'
            });
        }

        await note.deleteOne();

        res.json({
            success: true,
            message: 'Note deleted successfully'
        });
    } catch (error) {
        console.error('Delete Note Error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete note'
        });
    }
};
