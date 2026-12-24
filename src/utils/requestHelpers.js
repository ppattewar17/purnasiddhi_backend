// Copy only the listed top-level fields from a request body (blocks mass
// assignment of status, approval, assignment, internal notes, etc.).
export const pickFields = (body, keys) =>
    Object.fromEntries(keys.filter((key) => body?.[key] !== undefined).map((key) => [key, body[key]]));

// Turn Mongoose validation / cast errors into a readable 400 response
export const sendSaveError = (res, error, fallbackMessage) => {
    if (error?.name === 'ValidationError') {
        const messages = Object.values(error.errors).map((e) =>
            e.kind === 'enum' ? `Invalid value for ${e.path}` : e.message
        );
        return res.status(400).json({ success: false, error: messages[0], errors: messages });
    }
    if (error?.name === 'CastError') {
        return res.status(400).json({ success: false, error: `Invalid value for ${error.path}` });
    }
    console.error(fallbackMessage, error);
    return res.status(500).json({ success: false, error: fallbackMessage });
};

// True when a YYYY-MM-DD / Date value is before today (local date)
export const isPastDate = (value) => {
    if (!value) return false;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
};
