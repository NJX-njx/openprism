import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { FileText, Users, Sparkles, Zap } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <nav className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-white font-bold">P</span>
            </div>
            <span className="text-xl font-semibold">OpenPrism</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button>Get Started</Button>
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <main className="container mx-auto px-4 py-20">
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-5xl font-bold tracking-tight mb-6">
            AI-Powered LaTeX
            <span className="text-primary"> Scientific Writing Platform</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            A unified LaTeX workspace with unlimited collaborators, for free.
            Seamlessly integrate AI into your research writing and collaboration workflow.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/register">
              <Button size="lg" className="gap-2">
                <Sparkles className="w-5 h-5" />
                Start Writing
              </Button>
            </Link>
            <Link href="/demo">
              <Button size="lg" variant="outline">
                View Demo
              </Button>
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-20">
          <FeatureCard
            icon={<FileText className="w-6 h-6" />}
            title="Cloud LaTeX Editor"
            description="Real-time compilation preview, no local installation required"
          />
          <FeatureCard
            icon={<Users className="w-6 h-6" />}
            title="Unlimited Collaboration"
            description="Real-time co-editing, no more version conflicts"
          />
          <FeatureCard
            icon={<Sparkles className="w-6 h-6" />}
            title="AI-Assisted Writing"
            description="Proofreading, formatting, and intelligent fixes"
          />
          <FeatureCard
            icon={<Zap className="w-6 h-6" />}
            title="Fast Compilation"
            description="Incremental compilation, instant preview updates"
          />
        </div>

        {/* Editor Preview */}
        <div className="mt-20 rounded-xl overflow-hidden shadow-2xl border">
          <div className="bg-gray-800 px-4 py-2 flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="text-gray-400 text-sm ml-2">main.tex - OpenPrism</span>
          </div>
          <div className="bg-gray-900 p-4 h-80 flex">
            <div className="flex-1 font-mono text-sm text-gray-300">
              <pre>{`\\documentclass{article}
\\usepackage{amsmath}

\\title{My Research Paper}
\\author{Your Name}

\\begin{document}
\\maketitle

\\section{Introduction}
This is where your brilliant research begins...

\\begin{equation}
  E = mc^2
\\end{equation}

\\end{document}`}</pre>
            </div>
            <div className="w-px bg-gray-700" />
            <div className="flex-1 bg-white p-4 text-gray-800">
              <div className="text-center mb-4">
                <h2 className="text-xl font-bold">My Research Paper</h2>
                <p className="text-gray-600">Your Name</p>
              </div>
              <p className="font-bold">1 Introduction</p>
              <p className="mt-2">This is where your brilliant research begins...</p>
              <div className="mt-4 text-center">
                <span className="font-serif italic">E = mc²</span>
                <span className="text-gray-500 text-sm ml-2">(1)</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 mt-20 border-t">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">
            © 2026 OpenPrism. Open source under MIT License.
          </p>
          <div className="flex gap-4">
            <Link href="/docs" className="text-muted-foreground hover:text-foreground">
              Docs
            </Link>
            <Link href="https://github.com/your-org/openprism" className="text-muted-foreground hover:text-foreground">
              GitHub
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="p-6 rounded-xl border bg-card hover:shadow-lg transition-shadow">
      <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-4">
        {icon}
      </div>
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm">{description}</p>
    </div>
  );
}
