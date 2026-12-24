(function attachRegistrationUi(root, factory) {
  const api = factory();

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.RegistrationUi = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function registrationUiFactory() {
  function getRegistrationViewState(status, registrations = [], error = '') {
    if (status === 'loading') {
      return { kind: 'loading', message: 'Loading registrations...' };
    }
    if (status === 'error') {
      return { kind: 'error', message: error || 'Unable to load registrations.' };
    }
    if (status === 'success' && registrations.length === 0) {
      return { kind: 'empty', message: 'No registrations yet.' };
    }
    if (status === 'success') {
      return { kind: 'list', registrations };
    }
    return { kind: 'error', message: 'Unable to load registrations.' };
  }

  async function loadRegistrations(load, setState) {
    setState(getRegistrationViewState('loading'));
    try {
      const registrations = await load();
      setState(getRegistrationViewState('success', registrations));
    } catch (error) {
      setState(getRegistrationViewState('error', [], error.message));
    }
  }

  return { getRegistrationViewState, loadRegistrations };
});
