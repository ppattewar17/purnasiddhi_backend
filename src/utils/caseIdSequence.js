// Next sequential case ID for a prefix, e.g. "VISIT-202612-" -> "VISIT-202612-00004".
// Continues from the highest existing number (not a document count), so deleted
// records can never cause a duplicate ID.
export const nextCaseId = async (Model, prefix, pad = 5) => {
    const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const latest = await Model.findOne({ caseId: new RegExp(`^${escaped}\\d+$`) })
        .sort({ caseId: -1 })
        .select('caseId')
        .lean();
    const last = latest ? parseInt(latest.caseId.slice(prefix.length), 10) || 0 : 0;
    return `${prefix}${String(last + 1).padStart(pad, '0')}`;
};

export const monthPrefix = (code) => {
    const now = new Date();
    return `${code}-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-`;
};
