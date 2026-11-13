// Design approval states for a customized order line:
//   pending_preview   -> waiting for VEEN to upload a preview
//   preview_sent      -> waiting for the customer to approve or request changes
//   changes_requested -> waiting for VEEN to upload a new preview
//   approved          -> customer approved, printing can start
//
// An order has one overall status. States that need VEEN to act come first,
// so the admin never misses a design that is waiting on them.
export const summarizeDesignStatus = (items) => {
    const lines = (items || []).filter((item) => item.isCustom)
    if (lines.length === 0) return ''
    const states = lines.map((item) => item.design?.status || 'pending_preview')
    if (states.includes('changes_requested')) return 'changes_requested'
    if (states.includes('pending_preview')) return 'pending_preview'
    if (states.includes('preview_sent')) return 'preview_sent'
    return 'approved'
}
