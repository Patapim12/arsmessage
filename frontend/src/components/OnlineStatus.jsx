export default function OnlineStatus({ user }) {
  if (!user) return null;
  if (user.online) return <span className="online-status"><i /> online</span>;
  if (user.lastSeen) return <span className="muted-text">last seen {new Date(user.lastSeen).toLocaleString()}</span>;
  return <span className="muted-text">offline</span>;
}
