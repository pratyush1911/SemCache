import { useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import {
  loginWithEmail,
  loginWithGoogle,
  signupWithEmail,
} from "./auth";
import SemCacheLogo from "./SemCacheLogo";

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function AuthScreen() {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [theme] = useState(
    () => window.localStorage.getItem("semcache-ui-theme") || "light",
  );

  const shellRef = useRef(null);
  const formPanelRef = useRef(null);
  const showcasePanelRef = useRef(null);
  const formContentRef = useRef(null);
  const errorRef = useRef(null);
  const passwordIconRef = useRef(null);
  const submitButtonRef = useRef(null);
  const timelineRef = useRef(null);
  const animationContextRef = useRef(null);
  const isAnimatingRef = useRef(false);

  useLayoutEffect(() => {
    const context = gsap.context(() => {
      if (prefersReducedMotion()) return;

      gsap.fromTo(
        ".auth-enter",
        { autoAlpha: 0, y: 16 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.62,
          stagger: 0.055,
          ease: "power3.out",
          clearProps: "transform,opacity,visibility",
        },
      );
      gsap.fromTo(
        ".auth-visual-enter",
        { autoAlpha: 0, y: 14 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.09,
          delay: 0.16,
          ease: "power3.out",
          clearProps: "transform,opacity,visibility",
        },
      );
      gsap.fromTo(
        ".auth-flow-node",
        { autoAlpha: 0, scale: 0.96 },
        {
          autoAlpha: 1,
          scale: 1,
          duration: 0.48,
          stagger: 0.1,
          delay: 0.38,
          ease: "power2.out",
          clearProps: "transform,opacity,visibility",
        },
      );
    }, shellRef);
    animationContextRef.current = context;

    return () => {
      timelineRef.current?.kill();
      context.revert();
      animationContextRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    if (!error || !errorRef.current || prefersReducedMotion()) return;
    runInAnimationContext(() =>
      gsap.fromTo(
        errorRef.current,
        { autoAlpha: 0, y: -5, x: -3 },
        {
          autoAlpha: 1,
          y: 0,
          x: 0,
          duration: 0.28,
          ease: "power2.out",
        },
      ),
    );
  }, [error]);

function runInAnimationContext(animation) {
  const context = animationContextRef.current;

  if (context) {
    return context.add(animation);
  }

  return animation();
}

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    if (!prefersReducedMotion() && submitButtonRef.current) {
      runInAnimationContext(() =>
        gsap.fromTo(
          submitButtonRef.current,
          { scale: 1 },
          { scale: 0.985, duration: 0.12, repeat: 1, yoyo: true, ease: "power1.inOut" },
        ),
      );
    }

    try {
      if (isSignup) {
        await signupWithEmail(email, password);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError("");
    setLoading(true);

    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function toggleMode() {
    if (isAnimatingRef.current) return;

    const nextMode = !isSignup;
    setError("");
    if (prefersReducedMotion()) {
      setIsSignup(nextMode);
      return;
    }

    isAnimatingRef.current = true;
    const mobileLayout = window.matchMedia("(max-width: 820px)").matches;
    const content = formContentRef.current;
    const timeline = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onComplete: () => {
        isAnimatingRef.current = false;
      },
    });
    timelineRef.current = timeline;

    if (!mobileLayout) {
      timeline.to(
        formPanelRef.current,
        { xPercent: nextMode ? 100 : 0, duration: 0.82 },
        0,
      );
      timeline.to(
        showcasePanelRef.current,
        { xPercent: nextMode ? -100 : 0, duration: 0.82 },
        0,
      );
    }

    timeline.to(
      content,
      { autoAlpha: 0, y: 8, scale: 0.99, duration: 0.2 },
      0.2,
    );
    timeline.call(() => setIsSignup(nextMode), [], 0.39);
    timeline.fromTo(
      content,
      { autoAlpha: 0, y: 10, scale: 0.99 },
      {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        duration: 0.32,
        ease: "power2.out",
      },
      0.45,
    );
  }

  function animateField(event, focused) {
    if (prefersReducedMotion()) return;
    const target =
      event.currentTarget.closest(".auth-password-control") ||
      event.currentTarget;
    const screenStyles = getComputedStyle(shellRef.current);
    const accent = screenStyles.getPropertyValue("--auth-accent").trim();
    const border = screenStyles.getPropertyValue("--auth-line").trim();
    runInAnimationContext(() =>
      gsap.to(target, {
        scale: focused ? 1.006 : 1,
        borderColor: focused ? accent : border,
        boxShadow: focused
          ? "0 0 0 3px " + accent + "26"
          : "0 0 0 0 transparent",
        duration: focused ? 0.2 : 0.24,
        ease: "power2.out",
      }),
    );
  }

  function animateButton(event, active, pressed = false) {
    if (prefersReducedMotion()) return;
    runInAnimationContext(() =>
      gsap.to(event.currentTarget, {
        y: pressed ? 0 : active ? -2 : 0,
        scale: pressed ? 0.982 : active ? 1.008 : 1,
        duration: active ? 0.18 : 0.22,
        ease: "power2.out",
      }),
    );
  }

  function togglePassword() {
    setShowPassword((visible) => !visible);
    if (!prefersReducedMotion() && passwordIconRef.current) {
      runInAnimationContext(() =>
        gsap.fromTo(
          passwordIconRef.current,
          { scale: 0.78, rotation: -10 },
          { scale: 1, rotation: 0, duration: 0.24, ease: "back.out(1.8)" },
        ),
      );
    }
  }

  function handleInvalid(event) {
    if (prefersReducedMotion()) return;
    runInAnimationContext(() =>
      gsap.fromTo(
        event.currentTarget,
        { x: -4 },
        { x: 0, duration: 0.14, repeat: 2, yoyo: true, ease: "power1.inOut" },
      ),
    );
  }

  return (
    <main
      ref={shellRef}
      className="auth-screen"
      data-ui={theme}
    >
      <div className="auth-layout">
        <section
          ref={formPanelRef}
          className="auth-panel auth-form-panel"
          aria-label={isSignup ? "Create your SemCache account" : "Sign in to SemCache"}
        >
          <div className="auth-form-inner">
            <div className="auth-enter">
              <SemCacheLogo iconSize={38} className="auth-brand" />
            </div>

            <div ref={formContentRef} className="auth-form-content">
              <div className="auth-heading auth-enter">
                <p className="auth-eyebrow">
                  <LockKeyhole size={13} />
                  Your workspace, ready when you are
                </p>
                <h1>{isSignup ? "Create your account." : "Welcome back."}</h1>
                <p className="auth-subtitle">
                  {isSignup
                    ? "A clearer way to make every model call count."
                    : "Pick up where your models left off."}
                </p>
              </div>

              <form className="auth-form" onSubmit={handleSubmit}>
                <label className="auth-field auth-enter">
                  <span>Email address</span>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    onFocus={(event) => animateField(event, true)}
                    onBlur={(event) => animateField(event, false)}
                    onInvalid={handleInvalid}
                    placeholder="you@example.com"
                  />
                </label>

                <label className="auth-field auth-enter">
                  <span>Password</span>
                  <span className="auth-password-control">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete={isSignup ? "new-password" : "current-password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      onFocus={(event) => animateField(event, true)}
                      onBlur={(event) => animateField(event, false)}
                      onInvalid={handleInvalid}
                      placeholder="At least 6 characters"
                    />
                    <button
                      type="button"
                      className="auth-password-toggle"
                      onClick={togglePassword}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                    >
                      <span ref={passwordIconRef}>
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </span>
                    </button>
                  </span>
                </label>

                {error && (
                  <p ref={errorRef} className="auth-error" role="alert" aria-live="polite">
                    {error}
                  </p>
                )}

                <button
                  ref={submitButtonRef}
                  type="submit"
                  disabled={loading}
                  className="auth-primary-button auth-enter"
                  onPointerEnter={(event) => animateButton(event, true)}
                  onPointerLeave={(event) => animateButton(event, false)}
                  onPointerDown={(event) => animateButton(event, true, true)}
                  onPointerUp={(event) => animateButton(event, true)}
                >
                  <span>
                    {loading
                      ? "Please wait…"
                      : isSignup
                        ? "Create account"
                        : "Sign in"}
                  </span>
                  {!loading && <ArrowRight size={17} />}
                </button>
              </form>

              <div className="auth-divider auth-enter">
                <span />
                <p>or continue with</p>
                <span />
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="auth-google-button auth-enter"
                onPointerEnter={(event) => animateButton(event, true)}
                onPointerLeave={(event) => animateButton(event, false)}
                onPointerDown={(event) => animateButton(event, true, true)}
                onPointerUp={(event) => animateButton(event, true)}
              >
                <span className="auth-google-g" aria-hidden="true">G</span>
                Continue with Google
              </button>

              <p className="auth-switch auth-enter">
                {isSignup ? "Already have an account?" : "New to SemCache?"}
                <button
                  type="button"
                  onClick={toggleMode}
                  onPointerEnter={(event) => animateButton(event, true)}
                  onPointerLeave={(event) => animateButton(event, false)}
                  onPointerDown={(event) => animateButton(event, true, true)}
                  onPointerUp={(event) => animateButton(event, true)}
                >
                  {isSignup ? "Sign in" : "Create an account"}
                </button>
              </p>
            </div>

            <p className="auth-footnote auth-enter">
              Semantic memory for every model call.
            </p>
          </div>
        </section>

        <aside ref={showcasePanelRef} className="auth-panel auth-showcase">
          <div className="auth-showcase-top">
            <p className="auth-visual-enter auth-showcase-kicker">
              <span className="auth-status-dot" />
              Meaning in. Answers out.
            </p>

            <div className="auth-visual-enter auth-showcase-copy">
              <h2>
                Similar questions.
                <br />
                <em>Already solved.</em>
              </h2>
              <p>
                SemCache recognizes when a question means what you’ve answered
                before, then returns the saved response without another model call.
              </p>
            </div>
          </div>

          <div className="auth-visual-enter auth-flow" aria-label="How semantic caching works">
            <svg
              className="auth-flow-lines"
              viewBox="0 0 620 188"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M171 51 C222 51 214 94 269 94 H337" />
              <path d="M171 139 C222 139 214 94 269 94" />
              <path d="M337 94 H407" />
            </svg>

            <div className="auth-query-list">
              <p className="auth-flow-label">Incoming queries</p>
              <div className="auth-flow-node auth-query-node">
                <span className="auth-query-mark" />
                <span>Update my billing details</span>
              </div>
              <div className="auth-flow-node auth-query-node">
                <span className="auth-query-mark" />
                <span>Change my payment info</span>
              </div>
            </div>

            <div className="auth-match auth-flow-node">
              <div className="auth-match-ring">
                <span>0.93</span>
              </div>
              <p>meaning match</p>
            </div>

            <div className="auth-answer auth-flow-node">
              <p className="auth-flow-label">Cached response</p>
              <strong>“Open Settings, then choose Billing.”</strong>
              <span className="auth-answer-state">Retrieved in 11 ms</span>
            </div>
          </div>

          <div className="auth-showcase-footer">
            <div className="auth-visual-enter">
              <span className="auth-metric-value">11 ms</span>
              <span className="auth-metric-label">response returned</span>
            </div>
            <div className="auth-footer-rule" />
            <div className="auth-visual-enter">
              <span className="auth-metric-value">1 less</span>
              <span className="auth-metric-label">LLM call · lower API spend</span>
            </div>
            <p className="auth-visual-enter auth-showcase-note">
              One answer, remembered by meaning.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
