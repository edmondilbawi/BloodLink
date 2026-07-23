import {
  BLOOD_GROUPS,
  HOSPITAL,
  URGENCY_LEVELS,
  doctorMetadata,
  formatDateTimeLabel,
  getStatistics,
  listDoctors,
  listInventory,
  listRequests,
  listServices,
  urgencyVariant
} from "./context.js";

export const registerPublicRoutes = (router) => {
  router.get("/", async (req, res) => {
    const [allServices, allDoctors, inventory] = await Promise.all([
      listServices(),
      listDoctors(),
      listInventory()
    ]);

    res.render("pages/home", {
      title: "Home",
      currentPath: "/",
      hospital: HOSPITAL,
      stats: getStatistics(),
      services: allServices.slice(0, 6),
      doctors: allDoctors.slice(0, 3),
      inventory,
      criticalTypes: inventory.filter((item) => item.status === "Critical")
    });
  });

  router.get("/doctors", async (req, res) => {
    const filters = {
      specialty: req.query.specialty || "",
      availability: req.query.availability || "",
      gender: req.query.gender || "",
      experience: req.query.experience || ""
    };
    const [doctors, allDoctors] = await Promise.all([
      listDoctors(filters),
      listDoctors()
    ]);
    const meta = doctorMetadata(allDoctors);
    res.render("pages/doctors", {
      title: "Find a Doctor",
      currentPath: "/doctors",
      filters,
      doctors,
      specialties: meta.specialties,
      availabilityOptions: meta.availabilityOptions,
      genderOptions: meta.genderOptions
    });
  });

  router.get("/services", async (req, res) => {
    const [services, doctors] = await Promise.all([listServices(), listDoctors()]);
    res.render("pages/services", {
      title: "Services",
      currentPath: "/services",
      hospital: HOSPITAL,
      services,
      doctors
    });
  });

  router.get("/services/:slug", async (req, res, next) => {
    const [services, allDoctors] = await Promise.all([
      listServices(),
      listDoctors()
    ]);
    const service = services.find((item) => item.slug === req.params.slug);
    if (!service) return next();
    const doctors = allDoctors.filter(
      (doctor) =>
        service.doctorIds?.includes(doctor.id) ||
        doctor.service_slug === service.slug
    );
    return res.render("pages/service-detail", {
      title: service.name,
      currentPath: "/services",
      hospital: HOSPITAL,
      service,
      doctors
    });
  });

  router.get("/about", (req, res) => {
    res.render("pages/about", {
      title: "About",
      currentPath: "/about",
      hospital: HOSPITAL,
      stats: getStatistics()
    });
  });

  router.get("/contact", (req, res) => {
    res.render("pages/contact", {
      title: "Contact",
      currentPath: "/contact",
      hospital: HOSPITAL,
      adminOnlyMessage: Boolean(req.query.blood_request)
    });
  });

  router.get("/requests", async (req, res) => {
    const requests = (await listRequests()).map((request) => ({
      ...request,
      created_at_label: formatDateTimeLabel(request.created_at),
      urgencyVariant: urgencyVariant(request.urgency)
    }));

    res.render("pages/requests", {
      title: "Emergency Blood Requests",
      currentPath: "/requests",
      requests,
      bloodGroups: BLOOD_GROUPS,
      urgencyLevels: URGENCY_LEVELS
    });
  });
};
