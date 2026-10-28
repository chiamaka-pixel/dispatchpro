class WorkflowError(Exception):
    """A change to a job was refused.

    `code` is a short label. In Step 4 the API turns it into an HTTP answer.
    """

    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


# Who may make a move.
DISPATCH = "dispatch"  # an admin or dispatcher of the job's company
DRIVER = "driver"  # the driver assigned to this job

# The one table of allowed moves. It mirrors PRD.md, section 5.
# (from status, to status): who may do it
TRANSITIONS: dict[tuple[str, str], frozenset[str]] = {
    ("pending", "assigned"): frozenset({DISPATCH}),
    ("assigned", "accepted"): frozenset({DRIVER}),
    ("assigned", "pending"): frozenset({DISPATCH, DRIVER}),
    ("accepted", "picked_up"): frozenset({DRIVER}),
    ("picked_up", "in_transit"): frozenset({DRIVER}),
    ("in_transit", "delivered"): frozenset({DRIVER}),
    ("in_transit", "failed"): frozenset({DRIVER}),
    ("failed", "pending"): frozenset({DISPATCH}),
    ("failed", "returned"): frozenset({DISPATCH}),
    ("pending", "cancelled"): frozenset({DISPATCH}),
    ("assigned", "cancelled"): frozenset({DISPATCH}),
    ("accepted", "cancelled"): frozenset({DISPATCH}),
}