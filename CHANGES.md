# Leave Management Module — What Was Added/Changed

This document lists every file that was added or modified to build the Leave
Management feature on top of the original boilerplate, so you can review (or
explain) exactly what changed.

## Backend: HRMS_Modular_Monolithic_BolierPlate Without Git/

### New folder: Modules/LeaveFeature/ (mirrors Modules/TodoFeature/ structure)

- `LeaveFeature.Domain/LeaveFeature.Domain.csproj`
- `LeaveFeature.Domain/LeaveRequest.cs` — LeaveRequest, LeaveBalance entities; LeaveType, LeaveStatus enums; LeaveApprovalStep
- `LeaveFeature.Application/LeaveFeature.Application.csproj`
- `LeaveFeature.Application/DTO/LeaveRequestRequest.cs` — Create/Cancel/ActOn/GetAll/GetBalances request DTOs
- `LeaveFeature.Application/DTO/LeaveRequestResponse.cs` — matching response DTOs
- `LeaveFeature.Application/DTO/LeaveRequestValidator.cs` — FluentValidation rules
- `LeaveFeature.Application/DTO/LeaveRequestMapper.cs` — AutoMapper profiles
- `LeaveFeature.Application/DTO/LeaveRequestCreateCancelHandler.cs` — Create + Cancel handlers
- `LeaveFeature.Application/DTO/LeaveRequestActOnHandler.cs` — Approve/Reject handler (multi-level workflow)
- `LeaveFeature.Application/DTO/LeaveRequestQueryHandler.cs` — GetAll + GetBalances handlers
- `LeaveFeature.Application/Repository/ILeaveRequestRepository.cs` — repository interfaces
- `LeaveFeature.Infrastructure/LeaveFeature.Infrastructure.csproj`
- `LeaveFeature.Infrastructure/LeaveRequestRepository.cs` — EF Core config + repo for LeaveRequest
- `LeaveFeature.Infrastructure/LeaveBalanceRepository.cs` — EF Core config + repo for LeaveBalance (+ default seeding)
- `LeaveFeature.Infrastructure/ConfigureServiceExtension.cs` — DI registration (AddLeaveDependency)
- `LeaveFeature.GraphQL/LeaveFeature.GraphQL.csproj`
- `LeaveFeature.GraphQL/LeaveQuery.cs` — getAllLeaveRequests, getLeaveBalances
- `LeaveFeature.GraphQL/LeaveMutation.cs` — createLeaveRequest, cancelLeaveRequest, actOnLeaveRequest
- `LeaveFeature.GraphQL/LeaveGraphQLExtensions.cs` — AddLeaveGraphQL()

### Modified existing files

- `API/HRMS.API/HRMS.API.csproj` — added project references to LeaveFeature.GraphQL and LeaveFeature.Infrastructure
- `API/HRMS.API/RegisterDependencies/RepositoryRegistration.cs` — added `services.AddLeaveDependency(configuration);`
- `API/HRMS.API/RegisterDependencies/GraphQLModuleRegistration.cs` — added `.AddLeaveGraphQL()`
- `API/HRMS.API/Startup.cs` — added `LeaveFeature.Application` assembly to the MediatR/AutoMapper/FluentValidation scan list
- `API/HRMS.API/appsettings.json` — added LeaveRequest and LeaveBalance to the Postgres `Tables` list
- `HRMSBoilerPlate.slnx` — added a `/Modules/LeaveFeature/` solution folder with its 4 projects

**Not modified:** TodoFeature, UserFeature, ServiceRequestFeature, and the Shared/ layer were left untouched.

## Frontend: nextjs-boiler-plate-v16_0_3/

### New files

- `graphql/query/leave.ts` — GET_ALL_LEAVE_REQUESTS, GET_LEAVE_BALANCES
- `graphql/mutation/leave.ts` — CREATE_LEAVE_REQUEST, CANCEL_LEAVE_REQUEST, ACT_ON_LEAVE_REQUEST
- `lib/types/leave.ts` — TypeScript types mirroring backend DTOs
- `components/leave/LeaveBalanceWidget.tsx`
- `components/leave/LeaveRequestForm.tsx`
- `components/leave/LeaveApprovalQueue.tsx`
- `app/leave/page.tsx` — the assembled, role-aware Leave Management screen

**Not modified:** No existing frontend files were changed. The new `/leave` route
sits alongside the existing `/`, `/login`, and `/examples/table` routes and reuses
the existing Apollo/Redux/Session providers from `app/providers.tsx`.

## Known follow-ups (be ready to mention these)

1. **Not yet compiled with the real .NET SDK** — verify with `dotnet build` first.
   Verified instead by manual cross-reference against every shared-layer class used.
2. **No real auth/role system yet** — the Leave page uses a local role dropdown
   and a hardcoded demo user ID, standing in for the real identity provider the
   spec says is a future assumption (Section 7.1). Swap `DEMO_USER_ID` and the
   role dropdown for `useSession()` once real auth exists.
3. **Leave balances auto-seed on first read** — in production, HR would assign
   leave policies through a dedicated module instead of code defaulting everyone
   to 12/10/6 days.
4. **Security note (pre-existing, not introduced by this work):** `appsettings.json`
   contains a real-looking Key Vault client secret and Postgres password in
   plaintext. Move these to user-secrets / environment variables before any real
   deployment.
5. **Pre-existing npm advisory:** `next@16.0.3` has a known CVE
   (see `npm audit` output) — consider upgrading before shipping.
