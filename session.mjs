/** Synthetic app lifecycle model. No credentials, real identity services, or network. */
export function transition(state, event) {
  const {online, session, pending} = state;
  const next = {...state};
  if (event === 'network-down') return {...next, online:false};
  if (event === 'expire') return {...next, session: session === 'signed-out' ? session : 'expired'};
  if (event === 'save-draft') return {...next, pending:pending + 1};
  if (event === 'sign-in') return online ? {...next, session:'valid', screen:'home'} : next;
  if (!['navigate','relaunch','network-up'].includes(event)) throw new TypeError('Unknown scenario event');
  next.online = event === 'network-up' || online;
  next.screen = !next.online ? 'offline' : session === 'valid' ? 'home' : 'sign-in';
  if (next.online && session === 'expired') next.session = 'signed-out';
  return next;
}

export function runScenario(events) {
  let state = {online:true, session:'valid', pending:0, screen:'home'};
  return events.map(event => ({event, ... (state = transition(state, event))}));
}
