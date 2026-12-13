import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { sectionAnchor } from '../lib/parser.js';

const text = (children) => (Array.isArray(children) ? children.map(text).join('') : typeof children === 'string' ? children : children?.props ? text(children.props.children) : '');

function Heading({ level, children }) {
  const t = text(children);
  const m = t.match(/^(\d+)\.(\d+)\s/);
  const id = m ? sectionAnchor(`${m[1]}.${m[2]}`) : t.startsWith('🎯') ? 'pieges' : undefined;
  const Tag = `h${level}`;
  return <Tag id={id}>{children}</Tag>;
}

const components = {
  h2: (p) => <Heading level={2} {...p} />,
  h3: (p) => <Heading level={3} {...p} />,
  table: ({ children }) => <div className="table-wrap"><table>{children}</table></div>,
  a: ({ href, children }) => <a href={href} target={href?.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{children}</a>,
};

export function Markdown({ children }) {
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{children}</ReactMarkdown>
    </div>
  );
}

const inlineComponents = { p: ({ children }) => <span>{children}</span> };

export function InlineMd({ children }) {
  return <ReactMarkdown remarkPlugins={[remarkGfm]} components={inlineComponents}>{children}</ReactMarkdown>;
}
