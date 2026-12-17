// Registry of all module routes used by the nav mega-menu and module-navigation UI.
'use strict';

(function initModuleRouteData(root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
    return;
  }
  root.PlatoscaveModuleRouteData = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function buildModuleRouteData() {
  var moduleRoutes = [
    {
      title: 'Emergence',
      slug: 'emergence',
      path: 'emergence/',
      status: '',
      descriptor: 'Local rules yielding global patterns.',
      sections: "01 Conway's Game of Life / 02 GANTT meets Game of Life"
    },
    {
      title: 'Organisational Diagnostic',
      slug: 'maturity',
      path: 'maturity/',
      status: 'coming-soon',
      descriptor: 'A situation check for predictive vs adaptive contexts.',
      sections: 'Planned diagnostic'
    },
    {
      title: 'The Garbage Can Model',
      slug: 'garbage-can',
      path: 'garbage-can/',
      status: '',
      descriptor: 'Organisational choice under ambiguity.',
      sections: 'Organised Anarchy / Taxonomy / Concept animation / Explore / Assess'
    },
    {
      title: 'Learning & Feedback',
      slug: 'learning-feedback',
      path: 'learning-feedback/',
      status: '',
      descriptor: 'Where traditional control and adaptive learning coexist.',
      sections: 'Epistemic Bets / Feedback Debt'
    },
    {
      title: 'Products Over Projects',
      slug: 'products-over-projects',
      path: 'products-over-projects/',
      status: '',
      descriptor: 'Choosing product-mode or project-mode by dominant residual risk.',
      sections: 'Risk Lens / Taxonomy / Assessment'
    },
    {
      title: 'Interdependence & Coordination',
      slug: 'interdependence',
      path: 'interdependence/',
      status: '',
      descriptor: 'Classifying work structure, coordination fit, and the cost of mismatch.',
      sections: 'Coordination Fit / Diagnose / Cost of Mismatch'
    },
    {
      title: 'Flow & Queuing',
      slug: 'flow-queuing',
      path: 'flow-queuing/',
      status: '',
      descriptor: 'Why high utilization creates queues, delay, and amplified variability.',
      sections: 'Flow and Waiting / Taxonomy / Explore / Concept Map / Appendix'
    },
    {
      title: 'Boundary-free monitoring',
      slug: 'satellite-index',
      path: 'satellite-index/',
      status: '',
      demo: true,
      descriptor: 'Viewport-as-area-of-interest remote-sensing proof of concept.',
      sections: 'Overview / Explorer'
    },
    {
      title: 'Ambiguous Documents',
      slug: 'ambiguity-clarity',
      path: 'ambiguity-clarity/',
      status: '',
      descriptor: 'How ambiguous product documentation becomes precise enough to test and build.',
      sections: 'Ambiguous Documents / Document Map'
    },
    {
      title: 'Identity and Difference',
      slug: 'identity-and-difference',
      path: 'identity-and-difference/',
      status: '',
      descriptor: 'Why no boundary between overlapping classes escapes both errors, proved step by step.',
      sections: 'Overview / Setup / Derivation / Limits'
    }
  ];

  function normalizeModuleStatus(status) {
    return status === 'coming-soon' ? 'coming-soon' : '';
  }

  function cloneRoute(route) {
    return {
      title: (route && route.title) || '',
      slug: (route && route.slug) || '',
      path: (route && route.path) || '',
      status: normalizeModuleStatus(route && route.status),
      demo: !!(route && route.demo),
      descriptor: (route && route.descriptor) || '',
      sections: (route && route.sections) || ''
    };
  }

  function getModuleRoutes() {
    return moduleRoutes.map(cloneRoute);
  }

  function getModuleMenuItems() {
    return getModuleRoutes().map(function(route) {
      return {
        title: route.title,
        slug: route.slug,
        path: route.path,
        status: route.status,
        demo: route.demo
      };
    });
  }

  return {
    moduleRoutes: getModuleRoutes(),
    getModuleRoutes: getModuleRoutes,
    getModuleMenuItems: getModuleMenuItems
  };
}));
