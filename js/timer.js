/* =====================================================================
   timer.js — a countdown built on setInterval / clearInterval
   ---------------------------------------------------------------------
   setInterval(fn, 1000) calls fn every 1000 ms and RETURNS AN ID.
   clearInterval(id) stops that exact interval.

   The classic bug: clicking "Start" twice creates TWO intervals, so
   the clock ticks twice per second. The fix is the guard below: we
   keep the ID in one variable and ALWAYS call clearInterval() before
   starting a new interval.

   This file uses the "module pattern": an immediately-invoked function
   keeps intervalId and secondsLeft private, and only returns the
   functions other files are allowed to call.
   ===================================================================== */

const Timer = (function () {
  let intervalId = null;   // the ID returned by setInterval (null = not running)
  let secondsLeft = 0;     // the state the whole timer revolves around

  // Callbacks that app.js plugs in. Empty functions by default.
  let tickHandler = function () {};
  let expireHandler = function () {};

  // Runs once per second while the timer is running.
  function updateTimer() {
    secondsLeft = secondsLeft - 1;
    tickHandler(secondsLeft);

    if (secondsLeft <= 0) {
      secondsLeft = 0;
      stop();            // 1. stop the clock
      expireHandler();   // 2. let the app lock the input and show the score
    }
  }

  // Start (or resume) the countdown.
  function start(seconds) {
    // THE GUARD: clear any interval that is already running.
    // Without this line, every extra click on "Start" stacks another
    // interval and the timer speeds up.
    clearInterval(intervalId);

    if (typeof seconds === "number") {
      secondsLeft = seconds;           // new session
    }
    tickHandler(secondsLeft);          // draw the starting time right away
    intervalId = setInterval(updateTimer, 1000); // pass the function, do not call it
  }

  // Pause: keep secondsLeft so start() can resume later.
  function stop() {
    clearInterval(intervalId);
    intervalId = null;
  }

  // Stop and put a fresh amount of time on the clock.
  function reset(seconds) {
    stop();
    secondsLeft = seconds;
    tickHandler(secondsLeft);
  }

  // 125 -> "2:05"
  function format(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return minutes + ":" + String(seconds).padStart(2, "0");
  }

  return {
    start: start,
    stop: stop,
    reset: reset,
    format: format,
    isRunning: function () { return intervalId !== null; },
    getSecondsLeft: function () { return secondsLeft; },
    onTick: function (fn) { tickHandler = fn; },
    onExpire: function (fn) { expireHandler = fn; }
  };
})();
