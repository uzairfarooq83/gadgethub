import { useState } from 'react';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { PageHeader, SearchInput, TableWrap, Th, Td } from '../../components/admin/AdminUI';
import Pagination from '../../components/common/Pagination';
import { EmptyState, ErrorState } from '../../components/common/Feedback';
import { pkr, fmtDate, fmtDateTime } from '../../utils/format';

export default function Customers() {
  useTitle('Customers');
  const [tab, setTab] = useState('customers');
  const [q, setQ] = useState(''); const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch('/admin/customers', { search: q, page, limit: 20 });
  const { data: msgs } = useFetch('/admin/messages');
  const tb = (id, label) => <button onClick={() => setTab(id)} className={`rounded-lg px-4 py-2 text-sm font-bold ${tab === id ? 'bg-navy text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}>{label}</button>;
  return (
    <>
      <PageHeader title="Customers" subtitle="Registered customers, contact messages and newsletter sign-ups" />
      <div className="mb-4 flex gap-2">{tb('customers', 'Customers')}{tb('messages', `Messages${msgs ? ` (${msgs.messages.length})` : ''}`)}</div>
      {tab === 'customers' ? (
        <>
          <div className="mb-4 max-w-sm"><SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search name, email or phone" /></div>
          {error ? <ErrorState message={error} onRetry={reload} /> : !loading && !data.customers.length ? <EmptyState title="No customers yet" text="Customers appear here after they register." /> : (
            <><TableWrap><thead><tr><Th>Name</Th><Th>Email</Th><Th>Phone</Th><Th>Orders</Th><Th>Paid spend</Th><Th>Joined</Th></tr></thead>
              <tbody>{loading ? <tr><td colSpan={6} className="p-4"><div className="skeleton h-8" /></td></tr> : data.customers.map((c) => <tr key={c._id} className="border-t border-gray-100"><Td className="font-bold">{c.name}</Td><Td>{c.email}</Td><Td>{c.phone || '—'}</Td><Td>{c.orders}</Td><Td>{pkr(c.spent)}</Td><Td>{fmtDate(c.createdAt)}</Td></tr>)}</tbody></TableWrap>
              <Pagination page={data?.page || 1} pages={data?.pages || 0} onChange={setPage} /></>)}
        </>
      ) : !msgs?.messages.length ? <EmptyState title="No messages yet" text="Contact form submissions and newsletter sign-ups will show up here." /> : (
        <TableWrap><thead><tr><Th>Type</Th><Th>From</Th><Th>Email</Th><Th>Subject / message</Th><Th>Date</Th></tr></thead>
          <tbody>{msgs.messages.map((m) => <tr key={m._id} className="border-t border-gray-100 align-top"><Td>{m.type === 'contact' ? 'Contact' : 'Newsletter'}</Td><Td className="font-semibold">{m.name || '—'}</Td><Td><a className="text-brand" href={`mailto:${m.email}`}>{m.email}</a></Td><Td className="max-w-md">{m.subject && <p className="font-semibold">{m.subject}</p>}<p className="whitespace-pre-line text-gray-600">{m.message}</p></Td><Td>{fmtDateTime(m.createdAt)}</Td></tr>)}</tbody></TableWrap>)}
    </>
  );
}
