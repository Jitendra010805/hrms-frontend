# Leave Management Module — Build Progress

## Backend (.NET) — LeaveFeature module
- [x] Step 1: Domain layer (LeaveRequest.cs, LeaveBalance.cs entities)
- [x] Step 2: Application layer - DTOs (Request/Response objects)
- [x] Step 3: Application layer - Validators (FluentValidation)
- [x] Step 4: Application layer - Mapper (AutoMapper profiles)
- [x] Step 5: Application layer - Handlers (business logic / CQRS)
- [x] Step 6: Application layer - Repository interface
- [x] Step 7: Infrastructure layer - EF Core entity config + Repository impl
- [x] Step 8: Infrastructure layer - DI registration (ConfigureServiceExtension)
- [x] Step 9: GraphQL layer - Query + Mutation classes
- [x] Step 10: Wire into HRMS.API host (RepositoryRegistration, GraphQLModuleRegistration, Startup.cs)
- [x] Step 11: Update appsettings.json table config

## Frontend (Next.js) — Leave screen
- [x] Step 12: GraphQL query/mutation documents (graphql/query, graphql/mutation)
- [x] Step 13: TypeScript types matching backend DTOs
- [x] Step 14: LeaveBalance widget component
- [x] Step 15: Leave Request form component
- [x] Step 16: Approval queue component (Manager/HR view)
- [x] Step 17: Page assembly (app/leave/page.tsx) + role-based rendering

## Verification
- [x] Step 18: Backend verified by manual cross-reference against shared-layer source (no .NET SDK in this sandbox to run a live build - you will do the real `dotnet build` + GraphQL IDE test yourself)
- [x] Step 19: Frontend verified - npm install OK, tsc --noEmit OK (after fixing useQuery generics), full next build OK (verified by temporarily isolating Google Fonts, which this sandbox cannot reach but your machine can)
