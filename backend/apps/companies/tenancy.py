class CompanyScopedMixin:
    """Limits every query to the signed-in user's company.

    Put this FIRST in the list of base classes of any viewset whose model
    has a `company` field.
    """

    def get_queryset(self):
        queryset = super().get_queryset()
        # drf-spectacular builds the API description without a real user.
        if getattr(self, "swagger_fake_view", False):
            return queryset.none()
        company_id = self.request.user.company_id
        if company_id is None:
            return queryset.none()  # fail closed
        return queryset.filter(company_id=company_id)

    def perform_create(self, serializer):
        # Used from Phase 3. The company always comes from the user, never
        # from the request body, so nobody can create data in another company.
        serializer.save(company=self.request.user.company)