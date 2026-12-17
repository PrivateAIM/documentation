export const userRoutes = [
    {
        text: 'Overview',
        link: '/'
    },
    {
        text: 'Quick Start',
        collapsed: true,
        items: [
            {
                text: 'Submitting a Project Proposal',
                link: '/project'
            },
            {
                text: 'Starting an Analysis',
                link: '/analysis'
            },
            {
                text: 'Run Your First Analysis',
                link: '/run-your-first-analysis'
            }

        ]
    },
    {
        text: 'Python Core SDK',
        link: '/sdk-core-doc'
    },
    {
        text: 'Concepts/Tutorials',
        collapsed: true,
        items: [
            { text: 'Developing with the SDK', link: '/sdk-how-to' },
            {
                text: 'Analysis Coding',
                collapsed: true,
                items: [
                    { text: 'Introduction', link: '/analysis-coding' },
                    { text: 'Proxy Pattern', link: '/proxy-analysis-coding' },
                    {
                        text: 'Examples',
                        collapsed: true,
                        items: [
                            { text: 'Aggregation with fedstats', link: '/coding_examples/survival-regression' },
                            { text: 'Basic VCF QC', link: '/coding_examples/vcf-qc' },
                            { text: 'CLI Tools FastQC', link: '/coding_examples/cli-fastqc' },
                            { text: 'Deep Learning image classification', link: '/coding_examples/deep-learning-image-classifier' },
                            { text: 'Differential Privacy', link: '/coding_examples/differential-privacy-mvp' },
                            { text: 'Fedstats GLM', link: '/coding_examples/fedstats-logistic-regression' },
                            { text: 'Federated Logistic Regression', link: '/coding_examples/federated-logistic-regression' },
                            { text: 'GeMTeX text scores', link: '/coding_examples/gemtex-text-score-example' },
                            { text: 'Long COVID (PASC) Analysis', link: '/coding_examples/pasc-long-covid-analysis' },
                            { text: 'PPRL', link: '/coding_examples/record_linkage' },
                            { text: 'Body Part Regression', link: '/coding_examples/body-part-regression' },
                        ]
                    },
                ]

            },
            {
                text: 'Local Testing',
                collapsed: true,
                items: [
                    { text: 'Introduction', link: '/local-testing' },
                    {
                        text: 'Examples',
                        collapsed: true,
                        items: [
                            { text: 'Logistic Regression', link: '/testing_examples/local-testing-logistic-regression-example' },
                            { text: 'Differential Privacy', link: '/testing_examples/local-testing-dp-example' },
                            { text: 'Long COVID (PASC) Analysis', link: '/testing_examples/local-testing-pasc-example' },
                        ]
                    },
                ]
            },
            { text: 'FHIR Queries', link: '/fhir-query' },
            { text: 'Master Images', link: '/master-images' },
            // {text: 'Homomorphic Encryption', link: '/homomorphic-encryption'},
        ]
    },
    {
        text: 'Demo Instance',
        link: '/demo'
    },
]
