# FAQs as User. Proposals & Analysis 

### How do I get started as a User on FLAME?
1. Request Access: Contact the Hub administrator to be added to a Realm from your institution.
2. Receive Credentials: The assigned Admin of your organization will get a login credentials for the Hub UI and provide you the necessary rights to login in the Hub.
3. Log In: Navigate to the Hub UI and log in with your credentials.
4. Explore Projects: Browse available projects and proposals in your Realm.
5. Submit Analysis Request: If approved, you can start defining an analysis for your accepted project.
6. Write Your Code: Develop your [analysis script](/guide/user/analysis-coding.md) using the [FLAME Python SDK](https://github.com/PrivateAIM/python-sdk.git) as base for your entrypoint
7. Test Locally: [Test your analysis code](/guide/user/local-testing.md) locally before submitting to FLAME.
8. Submit for Review: Submit your script analysis to the Hub for node administrator approval.
9. Request your Node admin to set up a data store according to your proposal.
10. Monitor Execution: Once approved, execute your analysis across participating nodes in the Hub.

### What is a Proposal in FLAME?
A proposal in FLAME defines a research initiative involving multiple organizations or nodes.
It includes project metadata (title, description, objectives), specifies participating nodes/hospitals, and acts as a container for analyses.
Approval from node administrators is required before running analyses, enabling federated analysis across institutions on the same dataset questions.

### How do I submit a project proposal?
Create a proposal via Hub UI, specifying participants and details, then await administrative approval.
Alternatively, use the [FDPG](https://forschen-fuer-gesundheit.de/en/) for a project registry.

### How do I write and code an analysis?
To write an analysis for FLAME, use the STAR pattern (Secure Training And Aggregation for Research)
For more details, check [Analysis Coding](/guide/user/analysis-coding.md) section of this documentation.

### Can I test my analysis locally before running it on FLAME?
Yes, Use the `StarModelTester` for local testing before deployment.
For further information, check [local-testing](/guide/user/local-testing.md). 

### What coding examples are available?
Through the documentation you will find examples such like [run-your-first-analysis](/guide/user/run-your-first-analysis.md)
and further **examples** in the [Analysis Coding](/guide/user/analysis-coding) section of this documentation.

### Which _Group_ and _Master Image_ should I select for my analysis?
The choice of your Group and Image depends on the analysis script you intend to run and the required libraries. 
The available master images are pre-built with either R or Python, and include some common libraries pre-installed.
To see which libraries are pre-installed in each image, [check the existing master images](/guide/user/master-images.md#1-check-the-existing-master-images).

For further details, consult the Git repository at [git-master-images](https://github.com/PrivateAIM/master-images/tree/master/data).
Within this repository, the file `requirements.txt` lists the specific libraries and their versions pre-installed in each image. 
If your required library is not included in the existing images, you can create a custom image.
For more information on creating custom images, please refer to [create your master image](/guide/user/master-images.md#2-create-your-master-image).
