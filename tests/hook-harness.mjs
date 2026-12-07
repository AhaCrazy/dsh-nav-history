/**
 * Tiny hook runtime for tests that need real state and effects.
 *
 * The plain `ReactStub` in support.mjs renders a component once and never runs
 * effects, so it cannot see subscription-driven re-renders (a tool switch
 * hiding its bar, for example). This runtime keeps hook state between renders,
 * compares effect deps and re-renders when a setter runs.
 *
 * It renders one component: nested component elements are left as elements, so
 * only the mounted component's own hooks are tracked. That is enough for the
 * gate and bottom-bar surfaces, which render plain elements below themselves.
 */
let nextHookId = 0;
export function createHookRuntime() {
  let slots = [];
  let cursor = 0;
  let jobs = [];
  let renderFn = null;
  let renderProps = undefined;
  let rendering = false;
  let pending = false;
  let lastTree = null;

  function sameDeps(left, right) {
    if (!left || !right) return false;
    if (left.length !== right.length) return false;
    for (let index = 0; index < left.length; index += 1) {
      if (!Object.is(left[index], right[index])) return false;
    }
    return true;
  }

  function render() {
    if (rendering) {
      pending = true;
      return lastTree;
    }
    rendering = true;
    cursor = 0;
    jobs = [];
    try {
      lastTree = renderFn(renderProps);
    } finally {
      rendering = false;
    }
    for (const job of jobs) {
      if (job.hook.deps !== null && sameDeps(job.hook.deps, job.deps)) continue;
      if (typeof job.hook.cleanup === 'function') {
        try {
          job.hook.cleanup();
        } catch (error) {
          // ignore
        }
      }
      job.hook.deps = job.deps;
      const cleanup = job.fn();
      job.hook.cleanup = typeof cleanup === 'function' ? cleanup : null;
    }
    if (pending) {
      pending = false;
      return render();
    }
    return lastTree;
  }

  function requestRender() {
    if (rendering) {
      pending = true;
      return;
    }
    render();
  }

  const React = {
    createElement: (...args) => args,
    useId() {
      return React.useState(() => `hook-${++nextHookId}`)[0];
    },
    useState(initial) {
      const index = cursor;
      cursor += 1;
      if (!slots[index]) {
        slots[index] = { value: typeof initial === 'function' ? initial() : initial };
      }
      const hook = slots[index];
      return [
        hook.value,
        (next) => {
          const value = typeof next === 'function' ? next(hook.value) : next;
          if (Object.is(value, hook.value)) return;
          hook.value = value;
          requestRender();
        },
      ];
    },
    useEffect(fn, deps) {
      const index = cursor;
      cursor += 1;
      if (!slots[index]) slots[index] = { deps: null, cleanup: null };
      jobs.push({ hook: slots[index], fn, deps });
    },
    useRef(value) {
      const index = cursor;
      cursor += 1;
      if (!slots[index]) {
        slots[index] = { current: typeof value === 'function' ? value() : value };
      }
      return slots[index];
    },
    useMemo(factory) {
      return factory();
    },
  };

  return {
    React,
    mount(component, props) {
      renderFn = component;
      renderProps = props;
      slots = [];
      lastTree = null;
      return render();
    },
    unmount() {
      for (const hook of slots) {
        if (typeof hook.cleanup === 'function') {
          try {
            hook.cleanup();
          } catch (error) {
            // ignore
          }
        }
      }
      slots = [];
      jobs = [];
      lastTree = null;
    },
    get tree() {
      return lastTree;
    },
  };
}
