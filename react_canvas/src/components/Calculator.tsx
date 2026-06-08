"use client";

import React, { useState, useEffect, useRef } from "react";

// Tokenizer & Parser types
type TokenType = 'NUMBER' | 'OPERATOR' | 'LPAREN' | 'RPAREN' | 'FUNCTION' | 'CONSTANT' | 'EOF';

interface Token {
  type: TokenType;
  value: string;
}

// Tokenize the preprocessed string
function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  
  while (i < expr.length) {
    const char = expr[i];
    
    if (/\s/.test(char)) {
      i++;
      continue;
    }
    
    if (/[0-9.]/.test(char)) {
      let numStr = '';
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        numStr += expr[i];
        i++;
      }
      tokens.push({ type: 'NUMBER', value: numStr });
      continue;
    }
    
    if (char === '(') {
      tokens.push({ type: 'LPAREN', value: '(' });
      i++;
      continue;
    }
    
    if (char === ')') {
      tokens.push({ type: 'RPAREN', value: ')' });
      i++;
      continue;
    }
    
    if (char === '+' || char === '-' || char === '*' || char === '/' || char === '^' || char === '%') {
      tokens.push({ type: 'OPERATOR', value: char });
      i++;
      continue;
    }
    
    if (char === 'π' || char === 'e') {
      tokens.push({ type: 'CONSTANT', value: char });
      i++;
      continue;
    }
    
    if (/[a-zA-Z]/.test(char)) {
      let funcStr = '';
      while (i < expr.length && /[a-zA-Z]/.test(expr[i])) {
        funcStr += expr[i];
        i++;
      }
      tokens.push({ type: 'FUNCTION', value: funcStr });
      continue;
    }
    
    // Skip any unknown character
    i++;
  }
  
  tokens.push({ type: 'EOF', value: '' });
  return tokens;
}

class ExprParser {
  private tokens: Token[];
  private current = 0;
  private isRad: boolean;

  constructor(tokens: Token[], isRad: boolean = false) {
    this.tokens = tokens;
    this.isRad = isRad;
  }

  private peek(): Token {
    return this.tokens[this.current];
  }

  private match(type: TokenType, value?: string): boolean {
    const token = this.peek();
    if (token.type !== type) return false;
    if (value !== undefined && token.value !== value) return false;
    this.current++;
    return true;
  }

  private consume(type: TokenType, message: string): Token {
    const token = this.peek();
    if (token.type === type) {
      this.current++;
      return token;
    }
    throw new Error(message);
  }

  public parse(): number {
    const value = this.expression();
    if (this.peek().type !== 'EOF') {
      throw new Error("Unexpected character at end");
    }
    return value;
  }

  private expression(): number {
    let value = this.term();
    while (true) {
      if (this.match('OPERATOR', '+')) {
        value += this.term();
      } else if (this.match('OPERATOR', '-')) {
        value -= this.term();
      } else {
        break;
      }
    }
    return value;
  }

  private term(): number {
    let value = this.factor();
    while (true) {
      if (this.match('OPERATOR', '*')) {
        value *= this.factor();
      } else if (this.match('OPERATOR', '/')) {
        const divisor = this.factor();
        if (divisor === 0) throw new Error("Division by zero");
        value /= divisor;
      } else if (this.match('OPERATOR', '%')) {
        value %= this.factor();
      } else {
        break;
      }
    }
    return value;
  }

  private factor(): number {
    let value = this.power();
    while (this.match('OPERATOR', '^')) {
      value = Math.pow(value, this.power());
    }
    return value;
  }

  private power(): number {
    if (this.match('OPERATOR', '+')) {
      return this.power();
    }
    if (this.match('OPERATOR', '-')) {
      return -this.power();
    }
    return this.primary();
  }

  private primary(): number {
    const token = this.peek();

    if (this.match('NUMBER')) {
      return parseFloat(token.value);
    }

    if (this.match('CONSTANT')) {
      if (token.value === 'π') return Math.PI;
      if (token.value === 'e') return Math.E;
    }

    if (this.match('FUNCTION')) {
      const funcName = token.value;
      this.consume('LPAREN', `Expected '(' after function ${funcName}`);
      const arg = this.expression();
      this.consume('RPAREN', `Expected ')' after argument of ${funcName}`);

      switch (funcName.toLowerCase()) {
        case 'sin':
          return Math.sin(this.isRad ? arg : (arg * Math.PI) / 180);
        case 'cos':
          return Math.cos(this.isRad ? arg : (arg * Math.PI) / 180);
        case 'tan':
          return Math.tan(this.isRad ? arg : (arg * Math.PI) / 180);
        case 'ln':
          if (arg <= 0) throw new Error("Log boundary error");
          return Math.log(arg);
        case 'log':
          if (arg <= 0) throw new Error("Log boundary error");
          return Math.log10(arg);
        case 'sqrt':
          if (arg < 0) throw new Error("Square root of negative");
          return Math.sqrt(arg);
        case 'fact':
          return this.factorial(arg);
        default:
          throw new Error(`Unknown function: ${funcName}`);
      }
    }

    if (this.match('LPAREN')) {
      const value = this.expression();
      this.consume('RPAREN', "Expected ')'");
      return value;
    }

    throw new Error("Invalid expression syntax");
  }

  private factorial(n: number): number {
    if (n < 0 || !Number.isInteger(n)) throw new Error("Invalid factorial arg");
    if (n > 170) throw new Error("Overflow");
    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
  }
}

function autoCloseParentheses(expr: string): string {
  let openCount = 0;
  for (let i = 0; i < expr.length; i++) {
    if (expr[i] === '(') openCount++;
    if (expr[i] === ')') openCount--;
  }
  if (openCount > 0) {
    return expr + ')'.repeat(openCount);
  }
  return expr;
}

function preprocessExpression(expr: string): string {
  let s = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/');

  // Replace factorial syntax: e.g. "5!" -> "fact(5)"
  let oldS;
  do {
    oldS = s;
    s = s.replace(/(\d+(?:\.\d+)?|π|e)!/g, 'fact($1)');
    s = s.replace(/(\((?:[^()]+|\([^()]*\))*\))!/g, 'fact($1)');
  } while (s !== oldS);

  // Insert implicit multiplications:
  // 1. Number/Constant next to function: e.g. "2sin(" -> "2*sin("
  s = s.replace(/(\d+(?:\.\d+)?|[πe])(?=[a-zA-Z])/g, '$1*');

  // 2. Number/Constant/Right paren next to Left paren: e.g. "2(" -> "2*(", ")(" -> ")*("
  s = s.replace(/(\d+(?:\.\d+)?|[πe]|\))(?=\()/g, '$1*');

  // 3. Right paren next to Number/Constant: e.g. ")2" -> ")*2", ")π" -> ")*π"
  s = s.replace(/\)(?=\d|[πe])/g, ')*');

  // 4. Constant next to Constant or Number: e.g. "2π" -> "2*π"
  s = s.replace(/(\d+(?:\.\d+)?)(?=[πe])/g, '$1*');
  s = s.replace(/(π)(?=e)/g, '$1*');
  s = s.replace(/(e)(?=π)/g, '$1*');

  return s;
}

function evaluate(expr: string, isRad: boolean): number {
  const closedExpr = autoCloseParentheses(expr);
  const preprocessed = preprocessExpression(closedExpr);
  const tokens = tokenize(preprocessed);
  const parser = new ExprParser(tokens, isRad);
  return parser.parse();
}

interface HistoryItem {
  id: string;
  expression: string;
  result: string;
}

export default function Calculator() {
  const [expression, setExpression] = useState<string>("");
  const [displayValue, setDisplayValue] = useState<string>("0");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [isScientific, setIsScientific] = useState<boolean>(false);
  const [isRad, setIsRad] = useState<boolean>(false);
  const [hasError, setHasError] = useState<boolean>(false);
  const [lastAnswer, setLastAnswer] = useState<string>("0");
  const [justCalculated, setJustCalculated] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const displayEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll expression display to the right when it gets long
  useEffect(() => {
    if (displayEndRef.current) {
      displayEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [expression]);

  const handleKeyPress = (val: string) => {
    setHasError(false);
    setCopied(false);

    if (justCalculated) {
      setJustCalculated(false);
      // If pressing an operator, continue from last result
      if (['+', '-', '×', '÷', '^', '%', '!'].includes(val)) {
        setExpression(displayValue + val);
        return;
      } else {
        // If pressing a number or function, start fresh
        setExpression(val);
        setDisplayValue("0");
        return;
      }
    }

    setExpression((prev) => {
      // Prevent double decimals in a single number operand
      if (val === '.') {
        const parts = prev.split(/[\+\-\×\÷\^\(\)]/);
        const lastPart = parts[parts.length - 1];
        if (lastPart.includes('.')) return prev;
      }
      return prev + val;
    });
  };

  const handleClear = () => {
    setExpression("");
    setDisplayValue("0");
    setHasError(false);
    setCopied(false);
    setJustCalculated(false);
  };

  const handleBackspace = () => {
    if (justCalculated) {
      handleClear();
      return;
    }
    setHasError(false);
    setCopied(false);
    setExpression((prev) => {
      if (prev.length === 0) return prev;
      
      // Check for backspacing functions like "sin(", "cos(", "tan(", "log(", "ln(", "sqrt("
      const functionNames = ["sin(", "cos(", "tan(", "log(", "sqrt("];
      for (const name of functionNames) {
        if (prev.endsWith(name)) {
          return prev.slice(0, -name.length);
        }
      }
      if (prev.endsWith("ln(")) {
        return prev.slice(0, -3);
      }
      
      return prev.slice(0, -1);
    });
  };

  const handleCalculate = () => {
    if (!expression) return;
    
    try {
      const resultValue = evaluate(expression, isRad);
      
      // Format the result to avoid long floating point representations
      let formattedResult: string;
      if (Number.isNaN(resultValue) || !Number.isFinite(resultValue)) {
        throw new Error("Math Error");
      }
      
      // If it's a decimal, limit to 8 decimal places and remove trailing zeros
      if (resultValue.toString().includes('.')) {
        formattedResult = parseFloat(resultValue.toFixed(10)).toString();
      } else {
        formattedResult = resultValue.toString();
      }

      setDisplayValue(formattedResult);
      setLastAnswer(formattedResult);
      
      // Add to history
      const newItem: HistoryItem = {
        id: Math.random().toString(36).substring(2, 9),
        expression: expression,
        result: formattedResult
      };
      setHistory(prev => [newItem, ...prev].slice(0, 50)); // Limit to last 50 items
      setJustCalculated(true);
    } catch (err: any) {
      setHasError(true);
      setDisplayValue(err.message || "Error");
      setJustCalculated(true);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeElement = document.activeElement;
      // Don't intercept keyboard shortcuts if the user is focusing on an input field
      if (activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key >= '0' && e.key <= '9') {
        handleKeyPress(e.key);
      } else if (e.key === '.') {
        handleKeyPress('.');
      } else if (e.key === '+') {
        handleKeyPress('+');
      } else if (e.key === '-') {
        handleKeyPress('-');
      } else if (e.key === '*') {
        handleKeyPress('×');
      } else if (e.key === '/') {
        handleKeyPress('÷');
      } else if (e.key === '%') {
        handleKeyPress('%');
      } else if (e.key === '^') {
        handleKeyPress('^');
      } else if (e.key === '(') {
        handleKeyPress('(');
      } else if (e.key === ')') {
        handleKeyPress(')');
      } else if (e.key === '!') {
        handleKeyPress('!');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleCalculate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [expression, isRad, justCalculated, displayValue]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(displayValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const loadHistoryItem = (item: HistoryItem) => {
    setExpression(item.expression);
    setDisplayValue(item.result);
    setHasError(false);
    setJustCalculated(false);
    setShowHistory(false);
  };

  // Safe classes helpers
  const btnBaseClass = "h-[3.25rem] rounded-[0.85rem] flex items-center justify-center text-lg font-medium cursor-pointer transition-all duration-150 select-none active:scale-95";
  const btnNumClass = `${btnBaseClass} bg-zinc-800/60 text-zinc-100 border border-zinc-700/30 hover:bg-zinc-700/80 hover:border-zinc-600/50`;
  const sciBtnClass = "h-9 flex items-center justify-center rounded-lg bg-zinc-950/80 text-zinc-400 text-xs font-semibold border border-zinc-800/60 cursor-pointer transition-all duration-120 hover:bg-zinc-800/80 hover:text-white active:scale-95";

  return (
    <div className="relative w-full max-w-lg md:max-w-xl mx-auto overflow-hidden bg-zinc-900/90 text-white rounded-3xl border border-zinc-800 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] transition-all duration-300">
      
      {/* Background radial highlight */}
      <div className="absolute top-0 left-0 w-full h-48 bg-gradient-to-b from-indigo-500/10 via-purple-500/5 to-transparent pointer-events-none rounded-t-3xl" />

      {/* Header controls */}
      <div className="flex items-center justify-between px-6 pt-6 pb-2 relative z-10">
        <div className="flex items-center gap-2">
          {/* Mode indicators */}
          <span className="text-[10px] uppercase font-bold tracking-widest bg-zinc-800/80 px-2.5 py-1 rounded-full text-zinc-400 select-none border border-zinc-700/50">
            {isRad ? "Rad" : "Deg"}
          </span>
          <span className="text-[10px] uppercase font-bold tracking-widest bg-indigo-950/40 text-indigo-400 px-2.5 py-1 rounded-full select-none border border-indigo-900/30">
            Standard v1.0
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Rad/Deg toggle */}
          <button 
            onClick={() => setIsRad(!isRad)}
            className="p-1.5 rounded-lg text-xs font-semibold hover:bg-zinc-800 transition-colors text-zinc-400 hover:text-white"
            title="Toggle Radian/Degree mode"
          >
            {isRad ? "DEG" : "RAD"}
          </button>

          {/* Scientific Mode Toggle */}
          <button 
            onClick={() => setIsScientific(!isScientific)}
            className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${isScientific ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'}`}
            title="Toggle Scientific Mode"
          >
            SCI
          </button>

          {/* History Button */}
          <button 
            onClick={() => setShowHistory(!showHistory)}
            className={`p-2 rounded-lg transition-colors ${showHistory ? 'bg-zinc-800 text-indigo-400' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'}`}
            title="Calculation History"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Screen Display */}
      <div className="px-6 py-4 flex flex-col items-end justify-end min-h-[140px] relative z-10">
        {/* Expression trace */}
        <div className="w-full text-right overflow-x-auto whitespace-nowrap text-zinc-500 text-base md:text-lg font-medium py-1 tracking-wide select-all" style={{ scrollbarWidth: 'none' }}>
          <div className="inline-block" ref={displayEndRef}>
            {expression || <span className="opacity-0">0</span>}
          </div>
        </div>

        {/* Display value */}
        <div className="w-full flex items-center justify-between mt-2 select-all">
          <button 
            onClick={copyToClipboard}
            className={`p-2 rounded-lg text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300 transition-colors ${copied ? 'text-green-400 hover:text-green-300' : ''}`}
            title="Copy Result"
            disabled={hasError || displayValue === "0"}
          >
            {copied ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                <path d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5z" />
                <path d="M14 9a1 1 0 100-2H6a1 1 0 000 2h8z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
              </svg>
            )}
          </button>

          <div className={`text-4xl md:text-5xl font-semibold tracking-tight overflow-x-auto text-right select-all ${hasError ? 'text-rose-500 font-medium text-3xl md:text-4xl' : 'text-zinc-100'}`}>
            {displayValue}
          </div>
        </div>
      </div>

      {/* Keyboard Grid */}
      <div className="p-6 relative z-10 border-t border-zinc-800/80 bg-zinc-950/20 backdrop-blur-md rounded-b-3xl">
        <div className="flex gap-4">
          {/* Main keypad area */}
          <div className="flex-1 flex flex-col gap-3">
            
            {/* Scientific extra row (if toggled) */}
            {isScientific && (
              <div className="grid grid-cols-5 gap-2.5 animate-fadeIn duration-200">
                <button onClick={() => handleKeyPress("sin(")} className={sciBtnClass}>sin</button>
                <button onClick={() => handleKeyPress("cos(")} className={sciBtnClass}>cos</button>
                <button onClick={() => handleKeyPress("tan(")} className={sciBtnClass}>tan</button>
                <button onClick={() => handleKeyPress("π")} className={sciBtnClass}>π</button>
                <button onClick={() => handleKeyPress("e")} className={sciBtnClass}>e</button>
                
                <button onClick={() => handleKeyPress("ln(")} className={sciBtnClass}>ln</button>
                <button onClick={() => handleKeyPress("log(")} className={sciBtnClass}>log</button>
                <button onClick={() => handleKeyPress("sqrt(")} className={sciBtnClass}>√</button>
                <button onClick={() => handleKeyPress("^")} className={sciBtnClass}>x<sup>y</sup></button>
                <button onClick={() => handleKeyPress("!")} className={sciBtnClass}>n!</button>
              </div>
            )}

            {/* General row 1 */}
            <div className="grid grid-cols-4 gap-3">
              <button 
                onClick={handleClear}
                className={`${btnBaseClass} bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white shadow-md shadow-rose-950/20`}
              >
                AC
              </button>
              <button onClick={() => handleKeyPress("(")} className={`${btnBaseClass} bg-zinc-800/60 text-zinc-300 hover:bg-zinc-700/80`}>
                (
              </button>
              <button onClick={() => handleKeyPress(")")} className={`${btnBaseClass} bg-zinc-800/60 text-zinc-300 hover:bg-zinc-700/80`}>
                )
              </button>
              <button onClick={() => handleKeyPress("÷")} className={`${btnBaseClass} bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white font-bold`}>
                ÷
              </button>
            </div>

            {/* General row 2 */}
            <div className="grid grid-cols-4 gap-3">
              <button onClick={() => handleKeyPress("7")} className={btnNumClass}>7</button>
              <button onClick={() => handleKeyPress("8")} className={btnNumClass}>8</button>
              <button onClick={() => handleKeyPress("9")} className={btnNumClass}>9</button>
              <button onClick={() => handleKeyPress("×")} className={`${btnBaseClass} bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white font-bold`}>
                ×
              </button>
            </div>

            {/* General row 3 */}
            <div className="grid grid-cols-4 gap-3">
              <button onClick={() => handleKeyPress("4")} className={btnNumClass}>4</button>
              <button onClick={() => handleKeyPress("5")} className={btnNumClass}>5</button>
              <button onClick={() => handleKeyPress("6")} className={btnNumClass}>6</button>
              <button onClick={() => handleKeyPress("-")} className={`${btnBaseClass} bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white font-bold`}>
                -
              </button>
            </div>

            {/* General row 4 */}
            <div className="grid grid-cols-4 gap-3">
              <button onClick={() => handleKeyPress("1")} className={btnNumClass}>1</button>
              <button onClick={() => handleKeyPress("2")} className={btnNumClass}>2</button>
              <button onClick={() => handleKeyPress("3")} className={btnNumClass}>3</button>
              <button onClick={() => handleKeyPress("+")} className={`${btnBaseClass} bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white font-bold`}>
                +
              </button>
            </div>

            {/* General row 5 */}
            <div className="grid grid-cols-4 gap-3">
              <button onClick={() => handleKeyPress("%")} className={`${btnNumClass} font-medium text-lg`}>
                %
              </button>
              <button onClick={() => handleKeyPress("0")} className={btnNumClass}>0</button>
              <button onClick={() => handleKeyPress(".")} className={`${btnNumClass} font-bold`}>.</button>
              <button 
                onClick={handleCalculate}
                className={`${btnBaseClass} bg-gradient-to-r from-indigo-500 to-indigo-600 text-white hover:from-indigo-600 hover:to-indigo-700 shadow-lg shadow-indigo-600/25 font-bold`}
              >
                =
              </button>
            </div>

          </div>

          {/* Quick sidebar actions (Backspace) */}
          <div className="flex flex-col gap-3 justify-start">
            <button 
              onClick={handleBackspace}
              className="w-12 h-12 flex items-center justify-center rounded-xl bg-zinc-800/80 hover:bg-zinc-700/80 text-zinc-300 transition-all active:scale-95"
              title="Delete last input"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.41-6.41A2 2 0 0110.83 5H20a2 2 0 012 2v10a2 2 0 01-2 2h-9.17a2 2 0 01-1.42-.59L3 12z" />
              </svg>
            </button>
            <div className="flex-1 flex flex-col justify-end items-center text-[10px] text-zinc-600 select-none font-bold text-center h-full pb-2">
              <span className="tracking-widest uppercase mb-1" style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}>Keys</span>
              <span style={{ writingMode: 'vertical-rl' }}>ON</span>
            </div>
          </div>
        </div>
      </div>

      {/* History Drawer Slider */}
      {showHistory && (
        <div 
          className="absolute inset-0 bg-zinc-950/95 z-20 flex flex-col"
          style={{
            animation: "slideIn 250ms cubic-bezier(0.16, 1, 0.3, 1) forwards"
          }}
        >
          <div className="flex items-center justify-between p-6 border-b border-zinc-800/60">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Calculation History
            </h3>
            <div className="flex gap-2">
              <button 
                onClick={() => setHistory([])}
                className="text-xs text-rose-400 hover:text-rose-300 font-semibold px-2 py-1 rounded hover:bg-zinc-800 transition-colors"
                disabled={history.length === 0}
              >
                Clear All
              </button>
              <button 
                onClick={() => setShowHistory(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-zinc-500 space-y-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p className="text-sm">No calculations yet</p>
              </div>
            ) : (
              history.map((item) => (
                <div 
                  key={item.id}
                  onClick={() => loadHistoryItem(item)}
                  className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl hover:border-indigo-500/50 hover:bg-zinc-800/40 cursor-pointer group transition-all"
                >
                  <div className="text-right text-xs text-zinc-500 group-hover:text-zinc-400 font-mono overflow-x-auto py-1">
                    {item.expression}
                  </div>
                  <div className="text-right text-base font-semibold text-zinc-200 mt-1 font-mono overflow-x-auto">
                    = {item.result}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Styled Animations Injection */}
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }
        
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-fadeIn {
          animation: fadeIn 200ms ease-out forwards;
        }
      `}</style>
    </div>
  );
}
