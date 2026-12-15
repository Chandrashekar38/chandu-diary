# QA projects

Two independent, AI-assisted portfolio labs using entirely synthetic code and data. They demonstrate testing decisions and reproducible test commands, not verification of employer systems.

## Check-in API regression lab
[Simulation](checkin_service.py) • [Pytest suite](test_checkins.py)

The tests compare a single-item API with a batch version. They cover dealer, event and venue results, no match, duplicate items, malformed payloads and item-level failures. Expected outcomes are asserted independently, so the two versions cannot pass merely by agreeing on a wrong result.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m pytest -q test_checkins.py
```

This is an in-process test double, not a deployed service. It does not test networking, authentication, persistence or performance.

## Session recovery regression lab
[State model](session.mjs) • [Node test suite](session.test.mjs)

The tests cover session expiry on navigation and relaunch, a valid session on relaunch, and keeping a pending local draft across offline recovery and sign-in.

```sh
node --test session.test.mjs
```

This simulates app states; it does not execute native iOS or Android UI or test a real sign-in system.
