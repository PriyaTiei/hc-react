import { useState } from 'react';

export default function CommentDialog({ context, text, onSave, onClose }) {
  const [value, setValue] = useState(text);
  return (
    <div className="modal-backdrop show" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="commentTitle">
        <h3 id="commentTitle">Variance Comment</h3>
        <p>{context}</p>
        <label htmlFor="commentText">Custom comment</label>
        <textarea id="commentText" autoFocus maxLength="1000" placeholder="Enter comment for this department and selection" value={value} onChange={e => setValue(e.target.value)} />
        <div className="modal-actions"><button type="button" onClick={onClose}>Cancel</button><button type="button" className="save" onClick={() => onSave(value.trim())}>Save comment</button></div>
      </div>
    </div>
  );
}
