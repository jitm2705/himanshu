import { useState } from 'react';
import { Plus, Pencil, Trash2, Send, Undo2 } from 'lucide-react';
import { useStore } from '../store-context';
import { PageHead, SearchBox, Chips, DataTable, Status, Menu, Modal, Field, Confirm } from '../components/ui';
import { fmtDate, todayISO, contains, nextId } from '../utils';

export default function Content({ params }) {
  const { state, add, update, remove, set, toast } = useStore();
  const [q, setQ] = useState(params.get('q') || '');
  const [filter, setFilter] = useState('All');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const rows = state.posts.filter((p) => (filter === 'All' || p.status === filter) && (!q || contains(`${p.title} ${p.body}`, q)));
  const count = (s) => state.posts.filter((p) => p.status === s).length;

  const togglePublish = (p) => {
    const status = p.status === 'Published' ? 'Draft' : 'Published';
    update('posts', p.id, { status, updated: todayISO() });
    toast(status === 'Published' ? `“${p.title}” published` : `“${p.title}” moved to drafts`);
  };

  const doDelete = (p) => {
    const index = state.posts.findIndex((x) => x.id === p.id);
    remove('posts', p.id);
    toast('Post deleted', { action: { label: 'Undo', onClick: () => set('posts', (l) => [...l.slice(0, index), p, ...l.slice(index)]) } });
  };

  const columns = [
    { key: 'title', label: 'Title', render: (p) => <div><b>{p.title}</b><div className="muted small ellipsis clamp">{p.body}</div></div> },
    { key: 'author', label: 'Author' },
    { key: 'status', label: 'Status', render: (p) => <Status value={p.status} /> },
    { key: 'updated', label: 'Updated', render: (p) => fmtDate(p.updated) },
    {
      key: 'actions', label: '', sortable: false,
      render: (p) => (
        <Menu items={[
          { label: 'Edit', icon: Pencil, onClick: () => setEditing(p) },
          p.status === 'Published'
            ? { label: 'Unpublish', icon: Undo2, onClick: () => togglePublish(p) }
            : { label: 'Publish', icon: Send, onClick: () => togglePublish(p) },
          { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleting(p) },
        ]} />
      ),
    },
  ];

  return (
    <>
      <PageHead title="Content" sub="Blog posts and pages for your online store">
        <button className="btn-primary" onClick={() => setEditing('new')}><Plus size={15} /> New post</button>
      </PageHead>
      <div className="card">
        <div className="toolbar">
          <Chips value={filter} onChange={setFilter} options={[
            { value: 'All', label: 'All', count: state.posts.length },
            { value: 'Published', label: 'Published', count: count('Published') },
            { value: 'Draft', label: 'Drafts', count: count('Draft') },
          ]} />
          <SearchBox value={q} onChange={setQ} placeholder="Search posts..." />
        </div>
        <DataTable columns={columns} rows={rows} onRowClick={setEditing} initialSort={{ key: 'updated', dir: 'desc' }} />
      </div>

      {editing && <PostForm post={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSave={(data) => {
        if (editing === 'new') {
          add('posts', { id: nextId(state.posts, 'POST-'), author: state.profile.name, updated: todayISO(), ...data });
          toast(data.status === 'Published' ? 'Post published' : 'Draft saved');
        } else {
          update('posts', editing.id, { ...data, updated: todayISO() });
          toast('Post saved');
        }
        setEditing(null);
      }} />}

      <Confirm open={!!deleting} title="Delete post?" onClose={() => setDeleting(null)}
        message={deleting ? `“${deleting.title}” will be deleted.` : ''} onConfirm={() => doDelete(deleting)} />
    </>
  );
}

function PostForm({ post, onClose, onSave }) {
  const [title, setTitle] = useState(post?.title || '');
  const [body, setBody] = useState(post?.body || '');
  const [error, setError] = useState('');

  const save = (status) => {
    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters');
      return;
    }
    onSave({ title: title.trim(), body: body.trim(), status });
  };

  return (
    <Modal open title={post ? 'Edit post' : 'New post'} onClose={onClose} width={640}
      footer={<>
        <button className="btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn-outline" onClick={() => save('Draft')}>Save as draft</button>
        <button className="btn-primary" onClick={() => save('Published')}>Publish</button>
      </>}>
      <div className="form-grid">
        <Field label="Title" error={error} full><input value={title} onChange={(e) => { setTitle(e.target.value); setError(''); }} autoFocus /></Field>
        <Field label="Content" full hint={`${body.trim() ? body.trim().split(/\s+/).length : 0} words`}>
          <textarea rows={8} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your post..." />
        </Field>
      </div>
    </Modal>
  );
}
