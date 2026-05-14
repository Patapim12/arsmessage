import { Link } from 'react-router-dom';
import { ShieldAlert, Send, LogIn } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import Logo from '../components/Logo.jsx';
import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import { appealsApi } from '../api/appeals.js';
import { useAuth } from '../context/AuthContext.jsx';

const fallbackNotice = {
  kind: 'deleted',
  message: 'Ваш аккаунт удалён. Можно подать апелляцию.',
  reason: '',
  appealAllowed: true,
  user: null
};

export default function AccountRemovedPage() {
  const { accountRemovalNotice, clearAccountRemovalNotice } = useAuth();
  const notice = accountRemovalNotice || fallbackNotice;
  const removedWord = notice.kind === 'banned' ? 'заблокирован' : 'удалён';
  const title = notice.kind === 'banned' ? 'Аккаунт заблокирован' : 'Аккаунт удалён';
  const [form, setForm] = useState({
    email: notice.user?.email || '',
    message: ''
  });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setForm((current) => ({ ...current, email: current.email || notice.user?.email || '' }));
  }, [notice.user?.email]);

  const accountLine = useMemo(() => {
    if (!notice.user) return 'Аккаунт ArsMessage';
    return `${notice.user.displayName || notice.user.username || 'Аккаунт'}${notice.user.username ? ` · @${notice.user.username}` : ''}`;
  }, [notice.user]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await appealsApi.create({
        userId: notice.user?.id,
        username: notice.user?.username,
        displayName: notice.user?.displayName,
        email: form.email,
        reason: notice.reason,
        message: form.message
      });
      setSent(true);
      setForm((current) => ({ ...current, message: '' }));
    } catch (err) {
      setError(err.message || 'Не удалось отправить апелляцию');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page account-removed-page">
      <section className="auth-card account-removed-card">
        <Logo />
        <div className="removed-icon"><ShieldAlert size={42} /></div>
        <h1>{title}</h1>
        <p className="removed-main">Ваш аккаунт {removedWord}. Можно подать апелляцию.</p>
        <div className="appeal-summary">
          <strong>{accountLine}</strong>
          {notice.reason && <span>Причина: {notice.reason}</span>}
        </div>

        {sent ? <div className="alert success">Апелляция отправлена администраторам ArsMessage. После восстановления можно будет снова войти в аккаунт.</div> : null}
        {error ? <div className="alert error">{error}</div> : null}

        {notice.appealAllowed !== false && !sent ? <form className="stack" onSubmit={submit}>
          <Input label="Email для ответа" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
          <label className="field">
            <span>Текст апелляции</span>
            <textarea
              required
              minLength={8}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Напишите, почему аккаунт нужно восстановить. Например: Я считаю удаление ошибочным, прошу пересмотреть решение."
            />
          </label>
          <Button disabled={loading || form.message.trim().length < 8}><Send size={16} /> {loading ? 'Отправка...' : 'Подать апелляцию'}</Button>
        </form> : null}

        <div className="row gap removed-actions">
          <Link to="/login" onClick={clearAccountRemovalNotice}><Button variant="soft"><LogIn size={16} /> К странице входа</Button></Link>
          <Link to="/"><Button variant="ghost">На главную</Button></Link>
        </div>
      </section>
    </main>
  );
}
