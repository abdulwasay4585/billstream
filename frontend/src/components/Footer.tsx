import { Link } from 'react-router-dom';

export const Logo = () => (
  <div className="flex items-center gap-3">
    <div className="flex items-end gap-[3px]">
      <div className="w-[5px] h-5 bg-revenue-green rounded-full" />
      <div className="w-[5px] h-7 bg-revenue-green rounded-full" />
      <div className="w-[5px] h-4 bg-revenue-green rounded-full" />
    </div>
    <span className="font-heading font-bold text-xl tracking-tight text-white">BillStream</span>
  </div>
);

export default function Footer() {
  const columns = [
    { title: 'Product', links: ['Features', 'Architecture', 'Security', 'Pricing', 'Changelog'] },
    { title: 'Developers', links: ['API Reference', 'SDKs', 'Webhooks', 'Status', 'Sandbox'] },
    { title: 'Company', links: ['About', 'Blog', 'Careers', 'Privacy', 'Terms'] },
  ];

  return (
    <footer className="border-t border-brand-border py-16 px-6 bg-brand-primary w-full mt-auto">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between gap-10 mb-12">
          <div className="max-w-xs">
            <Logo />
            <p className="text-sm text-text-muted mt-4 leading-relaxed">
              Billing infrastructure for companies that move billions of dollars without error.
            </p>
          </div>
          {columns.map((col, i) => (
            <div key={i}>
              <div className="text-xs font-mono text-text-muted mb-4">{col.title.toUpperCase()}</div>
              <div className="space-y-2.5">
                {col.links.map((l) => {
                  if (l === 'API Reference') {
                    return (
                      <Link key={l} to="/api-reference" className="block text-sm text-text-secondary hover:text-white transition-colors">
                        {l}
                      </Link>
                    );
                  }
                  if (['Features', 'Architecture', 'Pricing'].includes(l)) {
                    return (
                      <a key={l} href={`/#${l.toLowerCase()}`} className="block text-sm text-text-secondary hover:text-white transition-colors">
                        {l}
                      </a>
                    );
                  }
                  if (col.title === 'Product' || col.title === 'Developers') {
                    return (
                      <Link key={l} to="/docs" className="block text-sm text-text-secondary hover:text-white transition-colors">
                        {l}
                      </Link>
                    );
                  }
                  return (
                    <Link
                      key={l}
                      to={`/${l.toLowerCase()}`}
                      className="block text-sm text-text-secondary hover:text-white transition-colors"
                    >
                      {l}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-brand-border pt-8 flex flex-col md:flex-row justify-between gap-4">
          <div className="text-xs text-text-muted font-mono">© 2024 BillStream, Inc. All rights reserved.</div>
          <div className="flex gap-6 text-xs text-text-muted">
            <span className="font-mono">SOC 2 Certified</span>
            <span className="font-mono">PCI DSS Level 1</span>
            <span className="font-mono">GDPR Ready</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
