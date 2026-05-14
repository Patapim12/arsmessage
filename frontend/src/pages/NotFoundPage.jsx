import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import Button from '../components/Button.jsx';

export default function NotFoundPage() {
  return <main className="screen-center stack"><Logo /><h1>404</h1><p className="muted-text">This ArsMessage page does not exist.</p><Link to="/"><Button>Go home</Button></Link></main>;
}
